import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, defer, delay, of, throwError } from 'rxjs';
import { LISTES_MOCK } from './shopping-lists-mocks';
import { ListeCourses, NOM_LISTE_MAX, NouvelleListe, cleLigne } from './shopping-list.model';

const LATENCE_MS = 400;
const copier = <T>(valeur: T): T => structuredClone(valeur);

function erreur(status: number, detail: string): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status, error: { detail } })).pipe(delay(LATENCE_MS));
}

/**
 * Listes de courses de l'utilisateur, simulées en mémoire.
 * Chaque méthode indique la route REST qu'elle remplacera.
 */
@Injectable({ providedIn: 'root' })
export class ShoppingListsApiService {
  private listes: ListeCourses[] = copier([...LISTES_MOCK]);
  private prochainId = Math.max(...LISTES_MOCK.map((l) => l.id)) + 1;

  /** GET /listes : actives et archivées, de la plus récente à la plus ancienne. */
  getListes(): Observable<ListeCourses[]> {
    return defer(() => of(copier([...this.listes].sort((a, b) => b.dateCreation.localeCompare(a.dateCreation)))))
      .pipe(delay(LATENCE_MS));
  }

  /** GET /listes/{id}. */
  getListe(id: number): Observable<ListeCourses> {
    const liste = this.trouver(id);
    return liste ? of(copier(liste)).pipe(delay(LATENCE_MS)) : erreur(404, 'Liste introuvable');
  }

  /** POST /listes : rien n'est coché dans une liste neuve. */
  creerListe(nouvelle: NouvelleListe): Observable<ListeCourses> {
    const nom = nouvelle.nom.trim();
    if (!nom || nom.length > NOM_LISTE_MAX) {
      return erreur(400, `Le nom de la liste fait entre 1 et ${NOM_LISTE_MAX} caractères`);
    }
    if (nouvelle.lignes.length === 0) {
      return erreur(400, 'Une liste contient au moins un produit');
    }
    return defer(() => {
      const liste: ListeCourses = {
        id: this.prochainId++,
        nom,
        dateCreation: new Date().toISOString().slice(0, 19),
        archivee: false,
        ticketSourceId: nouvelle.ticketSourceId,
        lignes: nouvelle.lignes.map((l) => ({ ...l, coche: false })),
      };
      this.listes.push(liste);
      return of(copier(liste));
    }).pipe(delay(LATENCE_MS));
  }

  /** PATCH /listes/{id}/lignes/{cle} { coche } : la clé distingue un produit d'un besoin personnalisé. */
  cocher(listeId: number, cle: string, coche: boolean): Observable<ListeCourses> {
    const liste = this.trouver(listeId);
    const ligne = liste?.lignes.find((l) => cleLigne(l) === cle);
    if (!liste || !ligne) {
      return erreur(404, 'Ligne introuvable');
    }
    if (liste.archivee) {
      return erreur(409, 'Une liste archivée ne se modifie plus');
    }
    ligne.coche = coche;
    return of(copier(liste)).pipe(delay(LATENCE_MS / 2));
  }

  /** PATCH /listes/{id} { archivee } : archive la liste, ou la restaure parmi les actives. */
  archiver(id: number, archivee = true): Observable<ListeCourses> {
    const liste = this.trouver(id);
    if (!liste) {
      return erreur(404, 'Liste introuvable');
    }
    liste.archivee = archivee;
    return of(copier(liste)).pipe(delay(LATENCE_MS));
  }

  /** DELETE /listes/{id} : définitif. */
  supprimer(id: number): Observable<void> {
    if (!this.trouver(id)) {
      return erreur(404, 'Liste introuvable');
    }
    this.listes = this.listes.filter((l) => l.id !== id);
    return of(undefined).pipe(delay(LATENCE_MS));
  }

  private trouver(id: number): ListeCourses | undefined {
    return this.listes.find((l) => l.id === id);
  }
}
