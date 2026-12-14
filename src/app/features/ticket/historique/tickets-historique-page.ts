import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ouvrirCreationListe } from '../../shopping-lists/creer-liste-dialog/creer-liste-dialog';
import { DateCourtePipe, EurosPipe } from '../partage/format';
import { TicketsApiService } from '../tickets-api';
import { TicketHistorique } from '../ticket.model';

/**
 * /historique : l'historique d'achats, porte d'entrée de l'import de tickets.
 * On y rouvre un achat ou on en refait une liste de courses.
 */
@Component({
  selector: 'kadi-tickets-historique-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatTableModule,
    DateCourtePipe,
    EurosPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tickets-historique-page.html',
  styleUrl: './tickets-historique-page.css',
})
export class TicketsHistoriquePageComponent implements OnInit {
  private readonly api = inject(TicketsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly colonnes = ['enseigne', 'date', 'total', 'articles', 'actions'] as const;
  protected readonly tickets = signal<TicketHistorique[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly taillePage = 10;
  protected readonly indexPage = signal(0);
  protected readonly page = computed(() =>
    this.tickets().slice(this.indexPage() * this.taillePage, (this.indexPage() + 1) * this.taillePage),
  );

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.getHistorique().pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (tickets) => this.tickets.set(tickets),
      error: () => this.erreur.set('Je n’ai pas pu charger ton historique d’achats. Réessaie dans un instant.'),
    });
  }

  protected creerListe(ticket: TicketHistorique): void {
    ouvrirCreationListe(this.dialog, { ticketId: ticket.id, enseigne: ticket.enseigne, acheteLe: ticket.acheteLe })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((liste) => {
        if (liste) {
          void this.router.navigate(['/shopping-lists', liste.id]);
        }
      });
  }
}
