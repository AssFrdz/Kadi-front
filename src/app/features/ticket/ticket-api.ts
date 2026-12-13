import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of, tap, throwError } from 'rxjs';
import { BASE_API } from '../../shared/api';
import { PRODUITS_MOCK, RAPPROCHEMENTS_MOCK } from './ticket-mocks';
import {
  DemandeImportTicket,
  NouveauProduit,
  Produit,
  Rapprochement,
  Ticket,
} from './ticket.model';
import { TicketDetailDto, TicketImporteDto, depuisDetail, depuisImport } from './ticket-dto';

/** Latence simulée des écrans d'administration, pour voir les états de chargement. */
const LATENCE_MS = 700;

const copier = <T>(valeur: T): T => structuredClone(valeur);

function erreur(status: number, detail: string): Observable<never> {
  // Même forme que les problem+json renvoyés par ErreursTicketHandler.
  return throwError(() => new HttpErrorResponse({ status, error: { detail } })).pipe(delay(LATENCE_MS));
}

/**
 * API F4. L'import et la lecture d'un ticket appellent le back (`POST /tickets`, `GET /tickets/{id}`).
 * La modération des rapprochements et la correction d'une ligne n'ont pas encore de route : elles restent
 * simulées en mémoire, avec les statuts d'erreur du back pour que les écrans les gèrent déjà.
 */
@Injectable({ providedIn: 'root' })
export class TicketApiService {
  private readonly http = inject(HttpClient);
  /**
   * Réponses d'import de la session. `GET /tickets/{id}` ne renvoie ni la correction proposée, ni les lignes
   * suspectes, ni le numéro du ticket : on les reprend de l'import pour les afficher juste après.
   */
  private readonly imports = new Map<number, Ticket>();
  private rapprochements: Rapprochement[] = copier([...RAPPROCHEMENTS_MOCK]);
  private readonly produits: Produit[] = copier([...PRODUITS_MOCK]);

  /** POST /tickets (multipart : fichier, reutiliserPrix, reutiliserCatalogue). */
  uploadTicket(demande: DemandeImportTicket): Observable<Ticket> {
    const formulaire = new FormData();
    formulaire.append('fichier', demande.fichier);
    formulaire.append('reutiliserPrix', String(demande.reutiliserPrix));
    formulaire.append('reutiliserCatalogue', String(demande.reutiliserCatalogue));
    return this.http.post<TicketImporteDto>(`${BASE_API}/tickets`, formulaire).pipe(
      map(depuisImport),
      tap((ticket) => this.imports.set(ticket.id, ticket)),
      map(copier),
    );
  }

  /** GET /tickets/{id}, complété par la réponse de l'import s'il vient d'avoir lieu. */
  getTicket(id: number): Observable<Ticket> {
    return this.http.get<TicketDetailDto>(`${BASE_API}/tickets/${id}`).pipe(
      map((dto) => {
        const lu = depuisDetail(dto);
        const importe = this.imports.get(id);
        return importe
          ? { ...lu, numeroTicket: importe.numeroTicket, correction: importe.correction, rangsSuspects: importe.rangsSuspects,
              lignesNonReconnues: importe.lignesNonReconnues, coherent: importe.coherent, message: importe.message }
          : lu;
      }),
    );
  }

  /**
   * Accepte la correction proposée. Le back l'a déjà appliquée à l'import (le montant enregistré est le montant
   * corrigé) ; faute de route `PATCH /tickets/{id}/lignes/{rang}`, l'acceptation n'est retenue que dans la session.
   */
  corrigerLigne(ticketId: number, rang: number, montant: number): Observable<Ticket> {
    const ticket = this.imports.get(ticketId);
    const ligne = ticket?.lignes.find((l) => l.rang === rang);
    if (!ticket || !ligne) {
      return erreur(404, 'Ligne introuvable');
    }
    ligne.montant = montant;
    ticket.totalCalcule = Math.round(ticket.lignes.reduce((somme, l) => somme + (l.montant ?? 0), 0) * 100) / 100;
    ticket.coherent = ticket.totalImprime === null || ticket.totalImprime === ticket.totalCalcule;
    if (ticket.correction?.rang === rang) {
      ticket.correction = null;
    }
    return of(copier(ticket));
  }

  /** GET /admin/rapprochements : lignes A_VALIDER et INCONNUE de tous les tickets. */
  getRapprochements(): Observable<Rapprochement[]> {
    return of(copier(this.rapprochements.filter((r) => r.etat === 'A_VALIDER' || r.etat === 'INCONNUE')))
      .pipe(delay(LATENCE_MS));
  }

  /** POST /admin/rapprochements/{ligneId}/validation : mémorise la correspondance pour l'enseigne. */
  valider(ligneId: number): Observable<Rapprochement> {
    return this.modifier(ligneId, (r) => {
      if (!r.produitPropose) {
        return 'Aucun produit proposé à valider';
      }
      r.etat = 'VALIDEE';
      return null;
    });
  }

  /** POST /admin/rapprochements/{ligneId}/refus : la ligne redevient INCONNUE. */
  refuser(ligneId: number): Observable<Rapprochement> {
    return this.modifier(ligneId, (r) => {
      r.etat = 'INCONNUE';
      r.produitPropose = null;
      return null;
    });
  }

  /** PUT /admin/rapprochements/{ligneId}/produit : associe la ligne à un produit existant. */
  associerProduit(ligneId: number, produitId: number): Observable<Rapprochement> {
    return this.modifier(ligneId, (r) => {
      const choisi = this.produits.find((p) => p.id === produitId);
      if (!choisi) {
        return 'Produit introuvable';
      }
      r.produitPropose = copier(choisi);
      r.score = 1;
      r.etat = 'VALIDEE';
      return null;
    });
  }

  /** POST /admin/rapprochements/{ligneId}/nouveau-produit : crée le produit puis l'associe. */
  creerProduit(ligneId: number, nouveau: NouveauProduit): Observable<Rapprochement> {
    if (!nouveau.libelle.trim()) {
      return erreur(400, 'Un produit a un libellé');
    }
    const cree: Produit = { id: Math.max(...this.produits.map((p) => p.id)) + 1, ...nouveau, libelle: nouveau.libelle.trim() };
    this.produits.push(cree);
    return this.associerProduit(ligneId, cree.id);
  }

  /** GET /catalogue/produits/suggestions?q= (déjà exposée par le module catalogue). */
  rechercherProduits(q: string): Observable<Produit[]> {
    const texte = normaliser(q);
    const resultats = texte.length < 2
      ? []
      : this.produits.filter((p) => normaliser(`${p.libelle} ${p.marque ?? ''}`).includes(texte)).slice(0, 7);
    return of(copier(resultats)).pipe(delay(LATENCE_MS / 2));
  }

  private modifier(ligneId: number, action: (r: Rapprochement) => string | null): Observable<Rapprochement> {
    const rapprochement = this.rapprochements.find((r) => r.ligneId === ligneId);
    if (!rapprochement) {
      return erreur(404, 'Proposition introuvable');
    }
    const probleme = action(rapprochement);
    return probleme ? erreur(409, probleme) : of(copier(rapprochement)).pipe(delay(LATENCE_MS));
  }
}

function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().trim();
}
