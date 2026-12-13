import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, Subject, catchError, debounceTime, distinctUntilChanged, finalize, map, of, switchMap } from 'rxjs';
import { CatalogueApi } from '../../catalogue/catalogue-api';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { ListeCourses, NOM_LISTE_MAX } from '../shopping-list.model';

interface ProduitChoisi {
  produitId: number;
  nom: string;
}

/**
 * « Nouvelle liste » : une liste partie de zéro. Les produits viennent du catalogue,
 * ou d'un clic sur ceux que l'utilisateur achète le plus souvent (historique d'achats).
 * Ouverte avec une liste existante, la même boîte ajoute les produits choisis à cette liste.
 */
@Component({
  selector: 'kadi-nouvelle-liste-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nouvelle-liste-dialog.html',
  styleUrl: './nouvelle-liste-dialog.css',
})
export class NouvelleListeDialogComponent {
  private readonly ref = inject<MatDialogRef<NouvelleListeDialogComponent, ListeCourses>>(MatDialogRef);
  /** Liste à compléter ; null pour créer une nouvelle liste. */
  protected readonly cible = inject<ListeCourses | null>(MAT_DIALOG_DATA, { optional: true }) ?? null;
  private readonly catalogue = inject(CatalogueApi);
  private readonly listes = inject(ShoppingListsApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly saisies = new Subject<string>();

  protected readonly nomMax = NOM_LISTE_MAX;
  protected readonly nom = signal('');
  protected readonly choisis = signal<ProduitChoisi[]>([]);
  protected readonly frequents = signal<ProduitChoisi[]>([]);
  protected readonly suggestions = signal<ProduitChoisi[]>([]);
  protected readonly recherche = signal('');
  protected readonly rechercheEnCours = signal(false);
  protected readonly erreurRecherche = signal('');
  protected readonly creation = signal(false);
  protected readonly erreur = signal('');

  protected readonly nomValide = computed(() => this.nom().trim().length > 0 && this.nom().length <= NOM_LISTE_MAX);
  protected readonly peutCreer = computed(() =>
    (this.cible !== null || this.nomValide()) && this.choisis().length > 0 && !this.creation());
  /** Les achats fréquents pas encore ajoutés. */
  protected readonly frequentsDisponibles = computed(() => {
    const ids = new Set(this.choisis().map((p) => p.produitId));
    return this.frequents().filter((p) => !ids.has(p.produitId));
  });

  constructor() {
    inject(TicketsApiService).getProduitsFrequents(6).pipe(takeUntilDestroyed()).subscribe({
      next: (produits) => this.frequents.set(produits.map(({ produitId, nom }) => ({ produitId, nom }))),
      error: () => this.frequents.set([]),
    });

    this.saisies.pipe(
      map((texte) => texte.trim()),
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((texte) => {
        this.erreurRecherche.set('');
        if (texte.length < 3) {
          this.rechercheEnCours.set(false);
          return of([]);
        }
        this.rechercheEnCours.set(true);
        return this.catalogue.suggerer(texte).pipe(
          map((produits) => produits.map((p) => ({ produitId: p.id, nom: p.libelle }))),
          catchError(() => {
            this.erreurRecherche.set('Le catalogue ne répond pas : ajoute plutôt un de tes achats fréquents.');
            return of([]);
          }),
          finalize(() => this.rechercheEnCours.set(false)),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((suggestions) => this.suggestions.set(suggestions));
  }

  protected rechercher(texte: string): void {
    this.recherche.set(texte);
    this.saisies.next(texte);
  }

  protected ajouter(produit: ProduitChoisi): void {
    if (!this.choisis().some((p) => p.produitId === produit.produitId)) {
      this.choisis.update((choisis) => [...choisis, produit]);
    }
  }

  protected retirer(produit: ProduitChoisi): void {
    this.choisis.update((choisis) => choisis.filter((p) => p.produitId !== produit.produitId));
  }

  protected dejaChoisi(produit: ProduitChoisi): boolean {
    return this.choisis().some((p) => p.produitId === produit.produitId);
  }

  protected creer(): void {
    if (!this.peutCreer()) {
      return;
    }
    this.creation.set(true);
    this.erreur.set('');
    this.ref.disableClose = true;
    const lignes = this.choisis().map(({ produitId, nom }) => ({ produitId, nom, quantite: 1 }));
    const envoi = this.cible
      ? this.listes.ajouter(this.cible.id, lignes)
      : this.listes.creerListe({ nom: this.nom(), ticketSourceId: null, lignes });
    envoi.pipe(
      finalize(() => {
        this.creation.set(false);
        this.ref.disableClose = false;
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (liste) => this.ref.close(liste),
      error: () => this.erreur.set(this.cible
        ? 'Les produits n’ont pas pu être ajoutés. Réessaie.'
        : 'La liste n’a pas pu être créée. Réessaie.'),
    });
  }
}

/** Ouvre la boîte de dialogue ; émet la liste créée, ou undefined si l'utilisateur annule. */
export function ouvrirNouvelleListe(dialog: MatDialog): Observable<ListeCourses | undefined> {
  return dialog
    .open<NouvelleListeDialogComponent, void, ListeCourses>(NouvelleListeDialogComponent, {
      width: '560px',
      maxWidth: 'calc(100vw - 24px)',
      autoFocus: 'first-tabbable',
    })
    .afterClosed();
}

/** Ouvre la boîte en mode ajout à `liste` ; émet la liste complétée, ou undefined si l'utilisateur annule. */
export function ouvrirAjoutArticles(dialog: MatDialog, liste: ListeCourses): Observable<ListeCourses | undefined> {
  return dialog
    .open<NouvelleListeDialogComponent, ListeCourses, ListeCourses>(NouvelleListeDialogComponent, {
      data: liste,
      width: '560px',
      maxWidth: 'calc(100vw - 24px)',
      autoFocus: 'first-tabbable',
    })
    .afterClosed();
}
