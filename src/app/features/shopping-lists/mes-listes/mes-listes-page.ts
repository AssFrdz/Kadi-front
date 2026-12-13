import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { Router, RouterLink } from '@angular/router';
import { filter, finalize, switchMap } from 'rxjs';
import { UtilisateurCourantService } from '../../../core/utilisateur/utilisateur-courant.service';
import { DateCourtePipe } from '../../ticket/partage/format';
import { confirmer } from '../confirmation-dialog/confirmation-dialog';
import { ouvrirNouvelleListe } from '../nouvelle-liste-dialog/nouvelle-liste-dialog';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { ListeCourses, nombreCoches } from '../shopping-list.model';

/**
 * /shopping-lists : listes actives et archivées, enregistrées dans le back. La liste principale (« Ma liste » de F1)
 * vient en tête ; elle ne s'archive ni ne se supprime, et s'ouvre sur /liste.
 */
@Component({
  selector: 'kadi-mes-listes-page',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    DateCourtePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mes-listes-page.html',
  styleUrl: './mes-listes-page.css',
})
export class MesListesPageComponent {
  private readonly api = inject(ShoppingListsApiService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly utilisateur = inject(UtilisateurCourantService);

  protected readonly listes = signal<ListeCourses[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly enCours = signal<ReadonlySet<number>>(new Set());
  protected readonly annonce = signal('');
  protected readonly onglet = signal(0);

  protected readonly actives = computed(() => this.listes().filter((l) => !l.archivee));
  protected readonly archivees = computed(() => this.listes().filter((l) => l.archivee));
  protected readonly coches = nombreCoches;

  constructor() {
    // Rechargées à chaque changement d'utilisateur simulé : chacun a ses propres listes.
    toObservable(this.utilisateur.id).pipe(takeUntilDestroyed()).subscribe(() => this.charger());
  }

  /** Nombre de besoins personnalisés (articles hors catalogue) de la liste. */
  protected personnalises(liste: ListeCourses): number {
    return liste.lignes.filter((l) => l.besoinPersonnelId != null).length;
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.getListes().pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (listes) => this.listes.set(listes),
      error: () => this.erreur.set('Je n’ai pas pu charger tes listes. Réessaie dans un instant.'),
    });
  }

  /** Crée une liste à la main, puis l'ouvre. */
  protected nouvelleListe(): void {
    ouvrirNouvelleListe(this.dialog).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((liste) => {
      if (liste) {
        void this.router.navigate(['/shopping-lists', liste.id]);
      }
    });
  }

  /** La principale s'ouvre sur la page de F1, qui gère aussi les quantités et la fusion. */
  protected lien(liste: ListeCourses): string | (string | number)[] {
    return liste.principale ? '/liste' : ['/shopping-lists', liste.id];
  }

  protected progression(liste: ListeCourses): number {
    return liste.lignes.length ? (nombreCoches(liste) / liste.lignes.length) * 100 : 0;
  }

  /** Archive une liste active, ou restaure une liste archivée. */
  protected basculerArchive(liste: ListeCourses): void {
    const archivee = !liste.archivee;
    this.occuper(liste.id, true);
    this.api.archiver(liste.id, archivee).pipe(
      finalize(() => this.occuper(liste.id, false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (modifiee) => {
        this.listes.update((listes) => listes.map((l) => (l.id === modifiee.id ? modifiee : l)));
        this.annonce.set(archivee ? `« ${liste.nom} » est archivée.` : `« ${liste.nom} » est de retour dans tes listes actives.`);
      },
      error: () => this.annonce.set(`Je n’ai pas pu modifier « ${liste.nom} ». Réessaie.`),
    });
  }

  protected supprimer(liste: ListeCourses): void {
    confirmer(this.dialog, {
      titre: 'Supprimer définitivement cette liste ?',
      message: `« ${liste.nom} » et ses ${liste.lignes.length} produits seront effacés. Cette action est irréversible.`,
      libelleConfirmer: 'Supprimer',
    }).pipe(
      filter(Boolean),
      switchMap(() => {
        this.occuper(liste.id, true);
        return this.api.supprimer(liste.id).pipe(finalize(() => this.occuper(liste.id, false)));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        this.listes.update((listes) => listes.filter((l) => l.id !== liste.id));
        this.annonce.set(`« ${liste.nom} » est supprimée.`);
      },
      error: () => this.annonce.set(`Je n’ai pas pu supprimer « ${liste.nom} ». Réessaie.`),
    });
  }

  protected occupe(liste: ListeCourses): boolean {
    return this.enCours().has(liste.id);
  }

  private occuper(id: number, occupe: boolean): void {
    this.enCours.update((ids) => {
      const suivants = new Set(ids);
      if (occupe) {
        suivants.add(id);
      } else {
        suivants.delete(id);
      }
      return suivants;
    });
  }
}
