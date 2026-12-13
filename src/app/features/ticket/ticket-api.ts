import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, delay, of, throwError } from 'rxjs';
import { PRODUITS_MOCK, RAPPROCHEMENTS_MOCK, TICKET_A_CORRIGER } from './ticket-mocks';
import { TicketsMockStore } from './tickets-mock-store';
import {
  DemandeImportTicket,
  NouveauProduit,
  Produit,
  Rapprochement,
  TYPES_ACCEPTES,
  Ticket,
  verifierFichier,
} from './ticket.model';

/** Latence simulée, pour voir les états de chargement. */
const LATENCE_MS = 700;

const copier = <T>(valeur: T): T => structuredClone(valeur);

function erreur(status: number, detail: string): Observable<never> {
  // Même forme que les problem+json renvoyés par ErreursTicketHandler.
  return throwError(() => new HttpErrorResponse({ status, error: { detail } })).pipe(delay(LATENCE_MS));
}

/**
 * API F4, simulée en mémoire.
 * Chaque méthode indique la route REST qu'elle remplacera ; les erreurs reprennent les statuts du back
 * pour que les écrans les gèrent déjà comme en vrai.
 */
@Injectable({ providedIn: 'root' })
export class TicketApiService {
  /** Partagé avec TicketsApiService : un ticket importé apparaît dans l'historique. */
  private readonly store = inject(TicketsMockStore);
  private readonly tickets = this.store.tickets;
  private rapprochements: Rapprochement[] = copier([...RAPPROCHEMENTS_MOCK]);
  private readonly produits: Produit[] = copier([...PRODUITS_MOCK]);

  /** POST /tickets (multipart : fichier, reutiliserPrix, reutiliserCatalogue). */
  uploadTicket(demande: DemandeImportTicket): Observable<Ticket> {
    const probleme = verifierFichier(demande.fichier);
    if (probleme) {
      return erreur(TYPES_ACCEPTES.includes(demande.fichier.type) ? 422 : 415, probleme);
    }
    return defer(() => {
      const ticket = this.store.ajouter({ ...copier(TICKET_A_CORRIGER), acheteLe: new Date().toISOString().slice(0, 19) });
      return of(copier(ticket));
    }).pipe(delay(LATENCE_MS * 2));
  }

  /** GET /tickets/{id}. */
  getTicket(id: number): Observable<Ticket> {
    const ticket = this.tickets.get(id);
    return ticket ? of(copier(ticket)).pipe(delay(LATENCE_MS)) : erreur(404, 'Ticket introuvable');
  }

  /** PATCH /tickets/{id}/lignes/{rang} : retient le montant corrigé (port CorrigerLigne). */
  corrigerLigne(ticketId: number, rang: number, montant: number): Observable<Ticket> {
    const ticket = this.tickets.get(ticketId);
    const ligne = ticket?.lignes.find((l) => l.rang === rang);
    if (!ticket || !ligne) {
      return erreur(404, 'Ligne introuvable');
    }
    ligne.montant = montant;
    ticket.totalCalcule = Math.round(ticket.lignes.reduce((somme, l) => somme + (l.montant ?? 0), 0) * 100) / 100;
    ticket.coherent = ticket.totalImprime === ticket.totalCalcule;
    if (ticket.correction?.rang === rang) {
      ticket.correction = null;
    }
    return of(copier(ticket)).pipe(delay(LATENCE_MS));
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
