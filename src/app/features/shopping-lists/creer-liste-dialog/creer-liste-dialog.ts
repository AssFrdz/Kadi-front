import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, finalize } from 'rxjs';
import { DateAchatPipe } from '../../ticket/partage/format';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ProduitAchete } from '../../ticket/ticket.model';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { ListeCourses, NOM_LISTE_MAX } from '../shopping-list.model';

export interface CreerListeDonnees {
  ticketId: number;
  enseigne: string | null;
  acheteLe: string | null;
}

/**
 * « Créer une liste depuis ce ticket » : nom de la liste et produits à reprendre, tous cochés au départ.
 * Se ferme avec la liste créée, ou undefined si l'utilisateur annule.
 */
@Component({
  selector: 'kadi-creer-liste-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressSpinnerModule,
    DateAchatPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './creer-liste-dialog.html',
  styleUrl: './creer-liste-dialog.css',
})
export class CreerListeDialogComponent {
  protected readonly donnees = inject<CreerListeDonnees>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<CreerListeDialogComponent, ListeCourses>>(MatDialogRef);
  private readonly tickets = inject(TicketsApiService);
  private readonly listes = inject(ShoppingListsApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly nomMax = NOM_LISTE_MAX;
  protected readonly nom = signal('Courses semaine prochaine');
  protected readonly produits = signal<ProduitAchete[]>([]);
  protected readonly selection = signal<ReadonlySet<number>>(new Set());
  protected readonly chargement = signal(true);
  protected readonly creation = signal(false);
  protected readonly erreur = signal('');

  protected readonly nomValide = computed(() => this.nom().trim().length > 0 && this.nom().length <= NOM_LISTE_MAX);
  protected readonly toutSelectionne = computed(() => this.selection().size === this.produits().length);
  protected readonly peutCreer = computed(() => this.nomValide() && this.selection().size > 0 && !this.creation());

  constructor() {
    this.tickets.getProduitsAchetes(this.donnees.ticketId).pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (produits) => {
        this.produits.set(produits);
        this.selection.set(new Set(produits.map((p) => p.produitId)));
      },
      error: () => this.erreur.set('Je n’ai pas pu lire les produits de ce ticket.'),
    });
  }

  protected basculer(produitId: number, choisi: boolean): void {
    this.selection.update((ids) => {
      const suivante = new Set(ids);
      if (choisi) {
        suivante.add(produitId);
      } else {
        suivante.delete(produitId);
      }
      return suivante;
    });
  }

  protected toutBasculer(): void {
    this.selection.set(this.toutSelectionne() ? new Set() : new Set(this.produits().map((p) => p.produitId)));
  }

  protected creer(): void {
    if (!this.peutCreer()) {
      return;
    }
    this.creation.set(true);
    this.erreur.set('');
    this.ref.disableClose = true;
    const lignes = this.produits()
      .filter((p) => this.selection().has(p.produitId))
      .map(({ produitId, nom, quantite }) => ({ produitId, nom, quantite }));
    this.listes.creerListe({ nom: this.nom(), ticketSourceId: this.donnees.ticketId, lignes }).pipe(
      finalize(() => {
        this.creation.set(false);
        this.ref.disableClose = false;
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (liste) => this.ref.close(liste),
      error: () => this.erreur.set('La liste n’a pas pu être créée. Réessaie.'),
    });
  }
}

/** Ouvre la boîte de dialogue ; émet la liste créée, ou undefined si l'utilisateur annule. */
export function ouvrirCreationListe(dialog: MatDialog, donnees: CreerListeDonnees): Observable<ListeCourses | undefined> {
  return dialog
    .open<CreerListeDialogComponent, CreerListeDonnees, ListeCourses>(CreerListeDialogComponent, {
      data: donnees,
      width: '560px',
      maxWidth: 'calc(100vw - 24px)',
      autoFocus: 'first-tabbable',
    })
    .afterClosed();
}
