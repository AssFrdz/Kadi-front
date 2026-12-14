import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, finalize, map, switchMap, tap } from 'rxjs';
import { ouvrirCreationListe } from '../../shopping-lists/creer-liste-dialog/creer-liste-dialog';
import { EtatBadge } from '../partage/etat-badge';
import { DateAchatPipe, DateCourtePipe, EurosPipe, ScorePipe } from '../partage/format';
import { TicketApiService } from '../ticket-api';
import { Correction, LigneTicket, Ticket } from '../ticket.model';
import { CorrectionOcrCardComponent } from './correction-ocr-card';

@Component({
  selector: 'kadi-ticket-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    EtatBadge,
    CorrectionOcrCardComponent,
    DateAchatPipe,
    DateCourtePipe,
    EurosPipe,
    ScorePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ticket-detail-page.html',
  styleUrl: './ticket-detail-page.css',
})
export class TicketDetailPageComponent {
  private readonly api = inject(TicketApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly colonnes = ['libelle', 'produit', 'prix', 'score', 'etat'] as const;
  protected readonly ticket = signal<Ticket | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly correctionEnCours = signal(false);
  /** Correction écartée par l'utilisateur : on ne la propose plus, le ticket reste à corriger. */
  protected readonly correctionRefusee = signal(false);
  protected readonly annonce = signal('');

  protected readonly correction = computed(() => (this.correctionRefusee() ? null : this.ticket()?.correction ?? null));
  protected readonly ligneCorrigee = computed(() => {
    const rang = this.correction()?.rang;
    return this.ticket()?.lignes.find((ligne) => ligne.rang === rang) ?? null;
  });
  protected readonly ecart = computed(() => {
    const ticket = this.ticket();
    return ticket?.totalImprime == null ? null : Math.round((ticket.totalCalcule - ticket.totalImprime) * 100) / 100;
  });
  protected readonly aDesProduits = computed(() => this.ticket()?.lignes.some((ligne) => ligne.produitId !== null) ?? false);
  /** Une liste peut aussi reprendre des articles inconnus, conservés comme besoins personnalisés. */
  protected readonly aDesArticles = computed(() => (this.ticket()?.lignes.length ?? 0) > 0);
  protected readonly bilan = computed(() => {
    const lignes = this.ticket()?.lignes ?? [];
    return {
      reconnues: lignes.filter((l) => l.etat === 'RAPPROCHEE_AUTO' || l.etat === 'VALIDEE').length,
      aValider: lignes.filter((l) => l.etat === 'A_VALIDER').length,
      inconnues: lignes.filter((l) => l.etat === 'INCONNUE').length,
    };
  });

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      map((params) => Number(params.get('id'))),
      tap(() => {
        this.chargement.set(true);
        this.erreur.set('');
        this.correctionRefusee.set(false);
      }),
      switchMap((id) => this.api.getTicket(id).pipe(
        // L'erreur est traitée ici pour que la page continue d'écouter les changements d'identifiant.
        catchError((erreur: unknown) => {
          this.ticket.set(null);
          this.erreur.set(
            erreur instanceof HttpErrorResponse && erreur.status === 404
              ? 'Ce ticket n’existe pas ou ne t’appartient pas.'
              : 'Je n’ai pas pu charger ce ticket. Réessaie dans un instant.',
          );
          return EMPTY;
        }),
        finalize(() => this.chargement.set(false)),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((ticket) => this.ticket.set(ticket));
  }

  protected accepterCorrection(correction: Correction): void {
    const ticket = this.ticket();
    if (!ticket || this.correctionEnCours()) {
      return;
    }
    this.correctionEnCours.set(true);
    this.api.corrigerLigne(ticket.id, correction.rang, correction.corrige).pipe(
      finalize(() => this.correctionEnCours.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (corrige) => {
        this.ticket.set(corrige);
        this.annonce.set(`Correction appliquée à la ligne ${correction.rang}.`);
      },
      error: () => this.annonce.set('La correction n’a pas pu être enregistrée. Réessaie.'),
    });
  }

  protected refuserCorrection(correction: Correction): void {
    this.correctionRefusee.set(true);
    this.annonce.set(`Correction de la ligne ${correction.rang} refusée : la valeur lue est conservée.`);
  }

  /** Ouvre la boîte de dialogue de création ; une fois la liste créée, on l'ouvre. */
  protected creerListe(ticket: Ticket): void {
    ouvrirCreationListe(this.dialog, { ticketId: ticket.id, enseigne: ticket.nomMagasinLu, acheteLe: ticket.acheteLe })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((liste) => {
        if (liste) {
          void this.router.navigate(['/shopping-lists', liste.id]);
        }
      });
  }

  /** La ligne dont le montant est encore la valeur mal lue. */
  protected enAttenteDeCorrection(ligne: LigneTicket): boolean {
    return this.correction()?.rang === ligne.rang;
  }

  protected estSuspecte(ligne: LigneTicket): boolean {
    return this.enAttenteDeCorrection(ligne) || (this.ticket()?.rangsSuspects.includes(ligne.rang) ?? false);
  }
}
