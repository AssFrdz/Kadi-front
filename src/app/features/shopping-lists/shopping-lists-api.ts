import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, from, last, map, of, switchMap } from 'rxjs';
import { BASE_API } from '../../shared/api';
import { ArticleAAjouter, LigneListe, ListeCourses, NouvelleListe } from './shopping-list.model';

const LISTES = `${BASE_API}/listes`;

type TypeReference = 'PRODUIT' | 'BESOIN_GENERIQUE' | 'BESOIN_PERSONNALISE';

/** Ligne telle que la renvoie le back (même forme que « Ma liste », F1). */
interface LigneDto {
  id: string;
  type: TypeReference;
  referenceId: number;
  libelle: string;
  quantite: number;
  coche: boolean;
}

interface ListeDto {
  id: number;
  nom: string;
  principale: boolean;
  archivee: boolean;
  dateCreation: string;
  ticketSourceId: number | null;
  lignes: LigneDto[];
}

interface AjoutDto {
  statut: 'AJOUTEE' | 'FUSIONNEE' | 'CONFIRMATION_REQUISE';
  ligneId: string | null;
  lignesCandidates: string[];
  liste: ListeDto;
}

function ligne(dto: LigneDto): LigneListe {
  const personnalise = dto.type === 'BESOIN_PERSONNALISE';
  return {
    id: dto.id,
    produitId: personnalise ? null : dto.referenceId,
    besoinPersonnelId: personnalise ? dto.referenceId : null,
    nom: dto.libelle,
    quantite: dto.quantite,
    coche: dto.coche,
  };
}

function liste(dto: ListeDto): ListeCourses {
  return { ...dto, lignes: dto.lignes.map(ligne) };
}

/**
 * Listes de courses de l'utilisateur, enregistrées dans le back (`/api/v1/listes`). La liste principale est
 * « Ma liste » de F1 (`/api/v1/liste`) ; les règles d'ajout et de fusion des lignes sont les siennes.
 */
@Injectable({ providedIn: 'root' })
export class ShoppingListsApiService {
  private readonly http = inject(HttpClient);

  /** La principale d'abord, puis de la plus récente à la plus ancienne. */
  getListes(): Observable<ListeCourses[]> {
    return this.http.get<ListeDto[]>(LISTES).pipe(map((listes) => listes.map(liste)));
  }

  getListe(id: number): Observable<ListeCourses> {
    return this.http.get<ListeDto>(`${LISTES}/${id}`).pipe(map(liste));
  }

  /** Crée la liste puis y ajoute ses articles, un par un. */
  creerListe(nouvelle: NouvelleListe): Observable<ListeCourses> {
    return this.http.post<ListeDto>(LISTES, { nom: nouvelle.nom.trim(), ticketSourceId: nouvelle.ticketSourceId }).pipe(
      switchMap((creee) => this.ajouter(creee.id, nouvelle.lignes)),
    );
  }

  /**
   * Ajoute des articles à une liste existante. Un article déjà présent est fusionné avec sa ligne (quantités
   * additionnées), comme dans « Ma liste ».
   */
  ajouter(listeId: number, articles: ArticleAAjouter[]): Observable<ListeCourses> {
    if (articles.length === 0) {
      return this.getListe(listeId);
    }
    return from(articles).pipe(
      concatMap((article) => this.ajouterUn(listeId, article)),
      last(),
      map(liste),
    );
  }

  cocher(listeId: number, ligneId: string, coche: boolean): Observable<ListeCourses> {
    return this.http.patch<ListeDto>(`${LISTES}/${listeId}/lignes/${ligneId}`, { coche }).pipe(map(liste));
  }

  /** Archive la liste, ou la restaure parmi les actives. La liste principale ne s'archive pas (409). */
  archiver(id: number, archivee = true): Observable<ListeCourses> {
    return this.http.patch<ListeDto>(`${LISTES}/${id}`, { archivee }).pipe(map(liste));
  }

  /** Définitif. La liste principale ne se supprime pas (409). */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${LISTES}/${id}`);
  }

  private ajouterUn(listeId: number, article: ArticleAAjouter): Observable<ListeDto> {
    const personnalise = article.besoinPersonnelId != null;
    const demande = {
      type: personnalise ? 'BESOIN_PERSONNALISE' : 'PRODUIT',
      referenceId: personnalise ? article.besoinPersonnelId : article.produitId,
      quantite: article.quantite,
      unite: 'ARTICLE',
    };
    return this.http.post<AjoutDto>(`${LISTES}/${listeId}/lignes`, demande).pipe(
      // Une ligne proche existe déjà : on fusionne avec elle plutôt que de demander à l'utilisateur.
      switchMap((ajout) => ajout.statut === 'CONFIRMATION_REQUISE'
        ? this.http.post<AjoutDto>(`${LISTES}/${listeId}/lignes`,
          { ...demande, decision: 'FUSIONNER', ligneAFusionner: ajout.lignesCandidates[0] })
        : of(ajout)),
      map((ajout) => ajout.liste),
    );
  }
}
