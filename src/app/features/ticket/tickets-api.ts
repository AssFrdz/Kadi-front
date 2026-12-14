import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { BASE_API } from '../../shared/api';
import { TicketApiService } from './ticket-api';
import { TicketResumeDto, resumer } from './ticket-dto';
import {
  ArticleInconnu,
  BesoinConserve,
  ContenuTicket,
  ProduitAchete,
  ProduitFrequent,
  Ticket,
  TicketHistorique,
} from './ticket.model';

/**
 * Historique d'achats : les tickets importés, relus pour en refaire des listes de courses.
 * S'appuie sur `GET /tickets` et `GET /tickets/{id}` ; les regroupements par produit sont calculés ici.
 */
@Injectable({ providedIn: 'root' })
export class TicketsApiService {
  private readonly http = inject(HttpClient);
  private readonly ticketApi = inject(TicketApiService);

  /** Du plus récent au plus ancien, comme les renvoie le back. */
  getHistorique(): Observable<TicketHistorique[]> {
    return this.tousLesTickets().pipe(map((tickets) => tickets.map(resumer)));
  }

  /** Les produits reconnus du ticket, une entrée par produit. */
  getProduitsAchetes(ticketId: number): Observable<ProduitAchete[]> {
    return this.ticketApi.getTicket(ticketId).pipe(map(produitsAchetes));
  }

  /** Produits reconnus et articles inconnus du ticket, pour en faire une liste. */
  getContenuTicket(ticketId: number): Observable<ContenuTicket> {
    return this.ticketApi.getTicket(ticketId).pipe(
      map((ticket) => ({ produits: produitsAchetes(ticket), inconnus: articlesInconnus(ticket) })),
    );
  }

  /** POST /tickets/{id}/besoins-personnalises : les articles choisis deviennent des besoins personnalisés (F1). */
  conserverArticles(ticketId: number, rangs: number[]): Observable<BesoinConserve[]> {
    return this.http.post<BesoinConserve[]>(`${BASE_API}/tickets/${ticketId}/besoins-personnalises`, { rangs });
  }

  /** Les produits achetés sur le plus de tickets. */
  getProduitsFrequents(limite = 5): Observable<ProduitFrequent[]> {
    return this.tousLesTickets().pipe(map((tickets) => produitsFrequents(tickets).slice(0, limite)));
  }

  /**
   * `GET /tickets` ne donne que des résumés : on relit chaque ticket pour connaître ses produits.
   * Un appel par ticket suffit pour l'historique d'un utilisateur ; un endpoint dédié pourra le remplacer.
   */
  private tousLesTickets(): Observable<Ticket[]> {
    return this.http.get<TicketResumeDto[]>(`${BASE_API}/tickets`).pipe(
      switchMap((resumes) => (resumes.length ? forkJoin(resumes.map((r) => this.ticketApi.getTicket(r.id))) : of([]))),
    );
  }
}

/** Regroupe les lignes par produit ; un produit pesé (0,532 kg) compte pour une unité. */
export function produitsAchetes(ticket: Ticket): ProduitAchete[] {
  const parProduit = new Map<number, ProduitAchete>();
  for (const ligne of ticket.lignes) {
    if (ligne.produitId === null) {
      continue;
    }
    const unites = Number.isInteger(ligne.quantite) ? ligne.quantite : 1;
    const deja = parProduit.get(ligne.produitId);
    if (deja) {
      deja.quantite += unites;
    } else {
      parProduit.set(ligne.produitId, { produitId: ligne.produitId, nom: ligne.produitLibelle ?? ligne.libelle, quantite: unites });
    }
  }
  return [...parProduit.values()];
}

/** Lignes du ticket rattachées à aucun produit (INCONNUE), dans l'ordre du ticket. */
export function articlesInconnus(ticket: Ticket): ArticleInconnu[] {
  return ticket.lignes
    .filter((ligne) => ligne.produitId === null && ligne.etat === 'INCONNUE')
    .map(({ rang, libelle }) => ({ rang, libelle }));
}

/** Compte les tickets où chaque produit apparaît ; à égalité, le plus récemment acheté passe devant. */
export function produitsFrequents(tickets: Ticket[]): ProduitFrequent[] {
  const parProduit = new Map<number, ProduitFrequent>();
  for (const ticket of tickets) {
    for (const produit of produitsAchetes(ticket)) {
      const deja = parProduit.get(produit.produitId);
      if (deja) {
        deja.nombreAchats += 1;
        if ((ticket.acheteLe ?? '') > (deja.dernierAchat ?? '')) {
          deja.dernierAchat = ticket.acheteLe;
        }
      } else {
        parProduit.set(produit.produitId, {
          produitId: produit.produitId,
          nom: produit.nom,
          nombreAchats: 1,
          dernierAchat: ticket.acheteLe,
        });
      }
    }
  }
  return [...parProduit.values()].sort(
    (a, b) => b.nombreAchats - a.nombreAchats || (b.dernierAchat ?? '').localeCompare(a.dernierAchat ?? ''),
  );
}
