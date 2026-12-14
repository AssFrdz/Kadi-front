import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DateCourtePipe, EurosPipe } from '../ticket/partage/format';
import { PrixRecentsApiService } from './prix-recents-api';
import { LIBELLES_CONFIANCE, LIBELLES_SOURCE, PrixRecent, SUFFIXES_UNITE } from './prix.model';
import { VariationPrix } from './variation-prix';

/** /prix : les prix fiables qui viennent de bouger, alimentés notamment par les tickets importés. */
@Component({
  selector: 'kadi-prix-page',
  imports: [RouterLink, MatButtonModule, MatProgressSpinnerModule, DateCourtePipe, EurosPipe, VariationPrix],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './prix-page.html',
  styleUrl: './prix-page.css',
})
export class PrixPageComponent implements OnInit {
  private readonly api = inject(PrixRecentsApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly prix = signal<PrixRecent[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  protected readonly confiances = LIBELLES_CONFIANCE;
  protected readonly sources = LIBELLES_SOURCE;
  protected readonly unites = SUFFIXES_UNITE;

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.getPrixRecents().pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (prix) => this.prix.set(prix),
      error: () => this.erreur.set('Je n’ai pas pu charger les prix. Réessaie dans un instant.'),
    });
  }
}
