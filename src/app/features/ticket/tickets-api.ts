import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { ProduitAchete, ProduitFrequent, Ticket, TicketHistorique } from './ticket.model';
import { TicketsMockStore } from './tickets-mock-store';

const LATENCE_MS = 500;

/**
 * Historique d'achats : les tickets importés, relus pour en refaire des listes de courses. Simulé en mémoire.
 * L'import et la correction restent dans TicketApiService.
 */
@Injectable({ providedIn: 'root' })
export class TicketsApiService {
  private readonly store = inject(TicketsMockStore);

  /** GET /tickets : du plus récent au plus ancien. */
  getHistorique(): Observable<TicketHistorique[]> {
    const historique = [...this.store.tickets.values()]
      .map(resumer)
      .sort((a, b) => (b.acheteLe ?? '').localeCompare(a.acheteLe ?? ''));
    return of(historique).pipe(delay(LATENCE_MS));
  }

  /** GET /tickets/{id}/produits : les produits reconnus du ticket, une entrée par produit. */
  getProduitsAchetes(ticketId: number): Observable<ProduitAchete[]> {
    const ticket = this.store.tickets.get(ticketId);
    if (!ticket) {
      return throwError(() => new HttpErrorResponse({ status: 404, error: { detail: 'Ticket introuvable' } }));
    }
    return of(produitsAchetes(ticket)).pipe(delay(LATENCE_MS));
  }

  /** GET /tickets/produits-frequents?limite= : les produits achetés sur le plus de tickets. */
  getProduitsFrequents(limite = 5): Observable<ProduitFrequent[]> {
    return of(produitsFrequents([...this.store.tickets.values()]).slice(0, limite)).pipe(delay(LATENCE_MS));
  }
}

function resumer(ticket: Ticket): TicketHistorique {
  return {
    id: ticket.id,
    enseigne: ticket.nomMagasinLu,
    acheteLe: ticket.acheteLe,
    total: ticket.totalImprime ?? ticket.totalCalcule,
    nombreArticles: ticket.lignes.length,
    nombreProduitsReconnus: ticket.lignes.filter((ligne) => ligne.produitId !== null).length,
  };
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
