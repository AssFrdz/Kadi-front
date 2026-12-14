import { ChangeDetectionStrategy, Component, DestroyRef, Signal, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { Observable, map } from 'rxjs';
import { UtilisateurCourantService } from '../../core/utilisateur/utilisateur-courant.service';
import { PrixRecentsApiService } from '../prix/prix-recents-api';
import { PrixRecent, SUFFIXES_UNITE } from '../prix/prix.model';
import { VariationPrix } from '../prix/variation-prix';
import { ouvrirNouvelleListe } from '../shopping-lists/nouvelle-liste-dialog/nouvelle-liste-dialog';
import { ShoppingListsApiService } from '../shopping-lists/shopping-lists-api';
import { ListeCourses, nombreCoches } from '../shopping-lists/shopping-list.model';
import { DateCourtePipe, EurosPipe } from '../ticket/partage/format';
import { TicketsApiService } from '../ticket/tickets-api';
import { ProduitFrequent, TicketHistorique } from '../ticket/ticket.model';


const NOMBRE_ELEMENTS = 3;

/** Accueil : le tableau de bord qui rassemble les actions principales de Kadi. */
@Component({
  selector: 'kadi-accueil',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, DateCourtePipe, EurosPipe, VariationPrix],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accueil.html',
  styleUrl: './accueil.css',
})
export class Accueil {
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly utilisateur = inject(UtilisateurCourantService);

  protected readonly listes = this.section(
    inject(ShoppingListsApiService).getListes().pipe(map((l) => l.filter((x) => !x.archivee).slice(0, NOMBRE_ELEMENTS))),
  );
  protected readonly achats = this.section<TicketHistorique[]>(
    inject(TicketsApiService).getHistorique().pipe(map((t) => t.slice(0, NOMBRE_ELEMENTS))),
  );
  protected readonly frequents = this.section<ProduitFrequent[]>(inject(TicketsApiService).getProduitsFrequents(5));
  protected readonly prix = this.section<PrixRecent[]>(inject(PrixRecentsApiService).getPrixRecents(4));

  protected readonly coches = nombreCoches;
  protected readonly unites = SUFFIXES_UNITE;

  protected nouvelleListe(): void {
    ouvrirNouvelleListe(this.dialog).pipe(takeUntilDestroyed(this.destroyRef)).subscribe((liste) => {
      if (liste) {
        void this.router.navigate(['/shopping-lists', liste.id]);
      }
    });
  }

  protected progression(liste: ListeCourses): number {
    return liste.lignes.length ? (nombreCoches(liste) / liste.lignes.length) * 100 : 0;
  }

  /** Charge une section du tableau de bord : undefined pendant le chargement, null en cas d'erreur. */
  private section<T>(source: Observable<T>): Signal<T | null | undefined> {
    const donnees = signal<T | null | undefined>(undefined);
    source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (valeur) => donnees.set(valeur),
      error: () => donnees.set(null),
    });
    return donnees.asReadonly();
  }
}
