import { Injectable } from '@angular/core';
import { TICKET_A_CORRIGER, TICKET_COHERENT, TICKET_SEMAINE } from './ticket-mocks';
import { Ticket } from './ticket.model';

/**
 * Tickets de l'utilisateur, en mémoire, partagés par les services simulés
 * (TicketApiService pour l'import, TicketsApiService pour l'historique).
 * Disparaît quand l'API sera branchée : le back est alors la seule source.
 */
@Injectable({ providedIn: 'root' })
export class TicketsMockStore {
  readonly tickets = new Map<number, Ticket>(
    [TICKET_A_CORRIGER, TICKET_COHERENT, TICKET_SEMAINE].map((ticket) => [ticket.id, structuredClone(ticket)]),
  );
  private prochainId = Math.max(...this.tickets.keys()) + 1;

  ajouter(ticket: Ticket): Ticket {
    const enregistre = { ...ticket, id: this.prochainId++ };
    this.tickets.set(enregistre.id, enregistre);
    return enregistre;
  }
}
