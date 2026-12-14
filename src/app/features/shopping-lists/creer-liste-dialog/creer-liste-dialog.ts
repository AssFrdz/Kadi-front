import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Observable, catchError, finalize, map, of, switchMap } from 'rxjs';
import { DateAchatPipe } from '../../ticket/partage/format';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ArticleInconnu, ProduitAchete } from '../../ticket/ticket.model';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { ArticleAAjouter, ListeCourses, NOM_LISTE_MAX } from '../shopping-list.model';

/** Liste qui recevra les articles : une nouvelle liste, ou l'identifiant d'une liste active. */
export type ListeCible = 'nouvelle' | number;

export interface CreerListeDonnees {
  ticketId: number;
  enseigne: string | null;
  acheteLe: string | null;
}

/**
 * « Créer une liste depuis ce ticket » : liste qui reçoit les articles (une nouvelle liste, nommée ici, ou une liste
 * active déjà enregistrée, « Ma liste » comprise) et produits à reprendre, tous cochés au départ.
 * Les articles que le catalogue n'a pas reconnus sont proposés aussi : ceux laissés cochés sont enregistrés comme
 * besoins personnalisés (F1), identifiables dans la liste et soumis à la modération de l'administrateur.
 * Se ferme avec la liste créée ou complétée, ou undefined si l'utilisateur annule.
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
    MatSelectModule,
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
  protected readonly cible = signal<ListeCible>('nouvelle');
  /** Listes actives qui peuvent recevoir les articles ; vide si elles n'ont pas pu être chargées. */
  protected readonly listesActives = signal<ListeCourses[]>([]);
  protected readonly produits = signal<ProduitAchete[]>([]);
  protected readonly selection = signal<ReadonlySet<number>>(new Set());
  protected readonly inconnus = signal<ArticleInconnu[]>([]);
  /** Rangs des articles inconnus à conserver. */
  protected readonly selectionInconnus = signal<ReadonlySet<number>>(new Set());
  protected readonly chargement = signal(true);
  protected readonly creation = signal(false);
  protected readonly erreur = signal('');

  protected readonly nouvelle = computed(() => this.cible() === 'nouvelle');
  protected readonly nomValide = computed(() => this.nom().trim().length > 0 && this.nom().length <= NOM_LISTE_MAX);
  protected readonly toutSelectionne = computed(() => this.selection().size === this.produits().length);
  protected readonly nombreChoisis = computed(() => this.selection().size + this.selectionInconnus().size);
  protected readonly peutCreer = computed(() =>
    (!this.nouvelle() || this.nomValide()) && this.nombreChoisis() > 0 && !this.creation());

  constructor() {
    this.tickets.getContenuTicket(this.donnees.ticketId).pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ produits, inconnus }) => {
        this.produits.set(produits);
        this.selection.set(new Set(produits.map((p) => p.produitId)));
        this.inconnus.set(inconnus);
        this.selectionInconnus.set(new Set(inconnus.map((a) => a.rang)));
      },
      error: () => this.erreur.set('Je n’ai pas pu lire les produits de ce ticket.'),
    });
    // Sans les listes existantes, on peut toujours créer une nouvelle liste.
    this.listes.getListes().pipe(
      map((listes) => listes.filter((l) => !l.archivee)),
      catchError(() => of([])),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((listes) => this.listesActives.set(listes));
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

  protected basculerInconnu(rang: number, choisi: boolean): void {
    this.selectionInconnus.update((rangs) => {
      const suivante = new Set(rangs);
      if (choisi) {
        suivante.add(rang);
      } else {
        suivante.delete(rang);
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
    const produits: ArticleAAjouter[] = this.produits()
      .filter((p) => this.selection().has(p.produitId))
      .map(({ produitId, nom, quantite }) => ({ produitId, nom, quantite }));
    const rangs = this.inconnus().filter((a) => this.selectionInconnus().has(a.rang)).map((a) => a.rang);
    // Les articles inconnus sont d'abord enregistrés comme besoins personnalisés, puis repris dans la liste.
    const besoins = rangs.length ? this.tickets.conserverArticles(this.donnees.ticketId, rangs) : of([]);
    besoins.pipe(
      map((conserves) => [
        ...produits,
        ...conserves.map((b) => ({ produitId: null, besoinPersonnelId: b.besoinId, nom: b.libelle, quantite: 1 })),
      ]),
      switchMap((lignes) => {
        const cible = this.cible();
        return cible === 'nouvelle'
          ? this.listes.creerListe({ nom: this.nom(), ticketSourceId: this.donnees.ticketId, lignes })
          : this.listes.ajouter(cible, lignes);
      }),
      finalize(() => {
        this.creation.set(false);
        this.ref.disableClose = false;
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (liste) => this.ref.close(liste),
      error: () => this.erreur.set(this.nouvelle()
        ? 'La liste n’a pas pu être créée. Réessaie.'
        : 'Les articles n’ont pas pu être ajoutés à la liste. Réessaie.'),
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
