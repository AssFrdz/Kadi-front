import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, filter, finalize, map, switchMap, tap } from 'rxjs';
import { DateCourtePipe } from '../../ticket/partage/format';
import { ouvrirAjoutArticles } from '../nouvelle-liste-dialog/nouvelle-liste-dialog';
import { confirmer } from '../confirmation-dialog/confirmation-dialog';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { LigneListe, ListeCourses, cleLigne, nombreCoches } from '../shopping-list.model';

/** /shopping-lists/:id : la liste en checklist, avec sa progression. */
@Component({
  selector: 'kadi-liste-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatIconModule,
    MatListModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    DateCourtePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './liste-detail-page.html',
  styleUrl: './liste-detail-page.css',
})
export class ListeDetailPageComponent {
  private readonly api = inject(ShoppingListsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly liste = signal<ListeCourses | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly action = signal(false);
  protected readonly annonce = signal('');

  protected readonly achetes = computed(() => {
    const liste = this.liste();
    return liste ? nombreCoches(liste) : 0;
  });
  protected readonly total = computed(() => this.liste()?.lignes.length ?? 0);
  protected readonly pourcentage = computed(() => (this.total() ? (this.achetes() / this.total()) * 100 : 0));
  protected readonly terminee = computed(() => this.total() > 0 && this.achetes() === this.total());

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      map((params) => Number(params.get('id'))),
      tap(() => {
        this.chargement.set(true);
        this.erreur.set('');
      }),
      switchMap((id) => this.api.getListe(id).pipe(
        catchError((erreur: unknown) => {
          this.liste.set(null);
          this.erreur.set(
            erreur instanceof HttpErrorResponse && erreur.status === 404
              ? 'Cette liste n’existe pas ou a été supprimée.'
              : 'Je n’ai pas pu charger cette liste. Réessaie dans un instant.',
          );
          return EMPTY;
        }),
        finalize(() => this.chargement.set(false)),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((liste) => this.liste.set(liste));
  }

  /** Coche ou décoche tout de suite, puis enregistre ; en cas d'échec, la case revient à son état. */
  protected cocher(ligne: LigneListe, coche: boolean): void {
    const liste = this.liste();
    if (!liste || liste.archivee) {
      return;
    }
    const cle = cleLigne(ligne);
    this.appliquer(cle, coche);
    this.api.cocher(liste.id, cle, coche).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: () => {
        this.appliquer(cle, !coche);
        this.annonce.set(`Je n’ai pas pu enregistrer « ${ligne.nom} ». Réessaie.`);
      },
    });
  }

  /** Ajoute des produits du catalogue ou des achats fréquents à cette liste. */
  protected ajouterArticles(): void {
    const liste = this.liste();
    if (!liste || liste.archivee) {
      return;
    }
    ouvrirAjoutArticles(this.dialog, liste).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((completee) => {
      if (completee) {
        this.liste.set(completee);
        this.annonce.set('Produits ajoutés à la liste.');
      }
    });
  }

  protected basculerArchive(): void {
    const liste = this.liste();
    if (!liste || this.action()) {
      return;
    }
    this.action.set(true);
    this.api.archiver(liste.id, !liste.archivee).pipe(
      finalize(() => this.action.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (modifiee) => {
        this.liste.set(modifiee);
        this.annonce.set(modifiee.archivee ? 'Liste archivée.' : 'Liste restaurée parmi tes listes actives.');
      },
      error: () => this.annonce.set('Je n’ai pas pu modifier la liste. Réessaie.'),
    });
  }

  protected supprimer(): void {
    const liste = this.liste();
    if (!liste || this.action()) {
      return;
    }
    confirmer(this.dialog, {
      titre: 'Supprimer définitivement cette liste ?',
      message: `« ${liste.nom} » et ses ${liste.lignes.length} produits seront effacés. Cette action est irréversible.`,
      libelleConfirmer: 'Supprimer',
    }).pipe(
      filter(Boolean),
      switchMap(() => {
        this.action.set(true);
        return this.api.supprimer(liste.id).pipe(finalize(() => this.action.set(false)));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => void this.router.navigate(['/shopping-lists']),
      error: () => this.annonce.set('Je n’ai pas pu supprimer la liste. Réessaie.'),
    });
  }

  protected readonly cleLigne = cleLigne;

  private appliquer(cle: string, coche: boolean): void {
    this.liste.update((liste) => liste && {
      ...liste,
      lignes: liste.lignes.map((l) => (cleLigne(l) === cle ? { ...l, coche } : l)),
    });
  }
}
