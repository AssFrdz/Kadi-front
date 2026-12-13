/** Listes de courses enregistrées (GET /api/v1/listes), recréées notamment à partir des tickets importés. */

export interface LigneListe {
  /** Identifiant de la ligne dans sa liste (UUID du back). */
  id: string;
  /** Produit du catalogue ; null pour un besoin personnalisé. */
  produitId: number | null;
  /** Besoin personnalisé de F1 (article inconnu conservé depuis un ticket) ; absent pour un produit. */
  besoinPersonnelId?: number | null;
  nom: string;
  /** Produit acheté (coché dans la liste). */
  coche: boolean;
  quantite: number;
}

export interface ListeCourses {
  id: number;
  nom: string;
  /** « Ma liste » (F1) : la liste principale, qui ne s'archive ni ne se supprime. */
  principale: boolean;
  /** Date ISO 8601. */
  dateCreation: string;
  archivee: boolean;
  /** Ticket d'origine, null pour une liste créée à la main. */
  ticketSourceId: number | null;
  lignes: LigneListe[];
}

/** Article à ajouter : un produit du catalogue, ou un besoin personnalisé déjà créé. */
export type ArticleAAjouter = Pick<LigneListe, 'produitId' | 'besoinPersonnelId' | 'nom' | 'quantite'>;

/** Ce qu'envoie la boîte de dialogue de création. */
export interface NouvelleListe {
  nom: string;
  ticketSourceId: number | null;
  lignes: ArticleAAjouter[];
}

export const NOM_LISTE_MAX = 80;

/** Identifie une ligne dans sa liste. */
export function cleLigne(ligne: Pick<LigneListe, 'id'>): string {
  return ligne.id;
}

export function nombreCoches(liste: ListeCourses): number {
  return liste.lignes.filter((ligne) => ligne.coche).length;
}
