import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { Observable, Subject, debounceTime, distinctUntilChanged, finalize, switchMap } from 'rxjs';
import { EtatBadge } from '../../ticket/partage/etat-badge';
import { ScorePipe } from '../../ticket/partage/format';
import { TicketApiService } from '../../ticket/ticket-api';
import { NouveauProduit, Produit, Rapprochement } from '../../ticket/ticket.model';

type Mode = 'associer' | 'creer';

@Component({
  selector: 'kadi-admin-rapprochements-page',
  imports: [
    MatAutocompleteModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    EtatBadge,
    ScorePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-rapprochements-page.html',
  styleUrl: './admin-rapprochements-page.css',
})
export class AdminRapprochementsPageComponent implements OnInit {
  private readonly api = inject(TicketApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recherches = new Subject<string>();

  protected readonly rapprochements = signal<Rapprochement[]>([]);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal('');
  /** Lignes dont une action est en cours : leurs boutons sont désactivés. */
  protected readonly enCours = signal<ReadonlySet<number>>(new Set());
  /** Une seule carte inconnue ouverte à la fois, en association ou en création. */
  protected readonly ouverte = signal<{ ligneId: number; mode: Mode } | null>(null);
  protected readonly suggestions = signal<Produit[]>([]);
  protected readonly annonce = signal('');

  protected readonly aValider = computed(() => this.rapprochements().filter((r) => r.etat === 'A_VALIDER'));
  protected readonly inconnus = computed(() => this.rapprochements().filter((r) => r.etat === 'INCONNUE'));

  constructor() {
    this.recherches.pipe(
      debounceTime(200),
      distinctUntilChanged(),
      switchMap((q) => this.api.rechercherProduits(q)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((produits) => this.suggestions.set(produits));
  }

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.getRapprochements().pipe(
      finalize(() => this.chargement.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (liste) => this.rapprochements.set(liste),
      error: () => this.erreur.set('Je n’ai pas pu charger les propositions. Réessaie.'),
    });
  }

  protected valider(r: Rapprochement): void {
    this.agir(r, this.api.valider(r.ligneId), `« ${r.libelleOcr} » validé : la correspondance est mémorisée pour ${r.enseigne}.`);
  }

  protected refuser(r: Rapprochement): void {
    this.agir(r, this.api.refuser(r.ligneId), `« ${r.libelleOcr} » refusé : la ligne passe dans les produits inconnus.`);
  }

  protected ouvrir(r: Rapprochement, mode: Mode): void {
    const dejaOuverte = this.estOuverte(r, mode);
    this.ouverte.set(dejaOuverte ? null : { ligneId: r.ligneId, mode });
    this.suggestions.set([]);
  }

  protected estOuverte(r: Rapprochement, mode: Mode): boolean {
    const ouverte = this.ouverte();
    return ouverte?.ligneId === r.ligneId && ouverte.mode === mode;
  }

  protected rechercher(texte: string): void {
    this.recherches.next(texte.trim());
  }

  protected afficherProduit(produit: Produit | string | null): string {
    return typeof produit === 'string' ? produit : produit?.libelle ?? '';
  }

  protected associer(r: Rapprochement, evenement: MatAutocompleteSelectedEvent): void {
    const produit = evenement.option.value as Produit;
    this.agir(r, this.api.associerProduit(r.ligneId, produit.id), `« ${r.libelleOcr} » associé à ${produit.libelle}.`);
  }

  protected creer(r: Rapprochement, libelle: string, marque: string, format: string): void {
    const nouveau: NouveauProduit = { libelle: libelle.trim(), marque: marque.trim() || null, format: format.trim() || null };
    if (!nouveau.libelle) {
      return;
    }
    this.agir(r, this.api.creerProduit(r.ligneId, nouveau), `Produit « ${nouveau.libelle} » créé et associé à « ${r.libelleOcr} ».`);
  }

  protected occupe(r: Rapprochement): boolean {
    return this.enCours().has(r.ligneId);
  }

  private agir(r: Rapprochement, action$: Observable<Rapprochement>, succes: string): void {
    if (this.occupe(r)) {
      return;
    }
    this.enCours.update((ids) => new Set(ids).add(r.ligneId));
    action$.pipe(
      finalize(() => this.enCours.update((ids) => {
        const reste = new Set(ids);
        reste.delete(r.ligneId);
        return reste;
      })),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (modifie) => {
        this.rapprochements.update((liste) => liste.map((x) => (x.ligneId === modifie.ligneId ? modifie : x)));
        if (this.ouverte()?.ligneId === r.ligneId) {
          this.ouverte.set(null);
        }
        this.annonce.set(succes);
      },
      error: () => this.annonce.set(`L’action sur « ${r.libelleOcr} » a échoué. Réessaie.`),
    });
  }
}
