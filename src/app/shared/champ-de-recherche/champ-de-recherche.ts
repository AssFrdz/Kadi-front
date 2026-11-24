import { Component, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  Subject,
  switchMap,
} from 'rxjs';

/** Règles de la charte (doc/charte-visuelle.md) : recherche dès 3 caractères, au plus 7 suggestions. */
const CARACTERES_MINIMUM = 3;
const SUGGESTIONS_MAXIMUM = 7;

/**
 * Champ de recherche avec suggestions, partagé par les écrans (produits, magasins).
 * On lui donne la fonction qui cherche et celle qui affiche un élément ; il renvoie l'élément choisi.
 * Il n'interroge l'API que 300 ms après la dernière touche, et ne garde que la dernière réponse.
 */
@Component({
  selector: 'app-champ-de-recherche',
  templateUrl: './champ-de-recherche.html',
  styleUrl: './champ-de-recherche.css',
})
export class ChampDeRecherche<T> {
  readonly identifiant = input.required<string>();
  readonly etiquette = input.required<string>();
  readonly indication = input('');
  /** Comment chercher : par exemple, rechercherProduits de PrixApi. */
  readonly chercher = input.required<(texte: string) => Observable<T[]>>();
  /** Ce qu'on affiche pour un élément : par exemple, le libellé d'un produit. */
  readonly libelle = input.required<(element: T) => string>();
  readonly choisi = output<T>();

  protected readonly texte = signal('');
  protected readonly suggestions = signal<T[]>([]);
  protected readonly aucunResultat = signal(false);
  protected readonly erreur = signal(false);
  protected readonly minimum = CARACTERES_MINIMUM;

  private readonly frappes = new Subject<string>();

  constructor() {
    this.frappes
      .pipe(
        debounceTime(300),
        map((texte) => texte.trim()),
        distinctUntilChanged(),
        switchMap((texte) =>
          texte.length < CARACTERES_MINIMUM
            ? of({ texte, resultats: [] as T[], enErreur: false })
            : this.chercher()(texte).pipe(
                map((resultats) => ({ texte, resultats, enErreur: false })),
                catchError(() => of({ texte, resultats: [] as T[], enErreur: true })),
              ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ texte, resultats, enErreur }) => {
        this.suggestions.set(resultats.slice(0, SUGGESTIONS_MAXIMUM));
        this.erreur.set(enErreur);
        this.aucunResultat.set(
          !enErreur && texte.length >= CARACTERES_MINIMUM && resultats.length === 0,
        );
      });
  }

  protected taper(texte: string): void {
    this.texte.set(texte);
    this.frappes.next(texte);
  }

  protected choisir(element: T): void {
    this.texte.set(this.libelle()(element));
    this.suggestions.set([]);
    this.aucunResultat.set(false);
    this.choisi.emit(element);
  }
}
