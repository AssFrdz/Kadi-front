/** Listes de courses, recréées notamment à partir des tickets importés. */

export interface LigneListe {
  produitId: number;
  nom: string;
  /** Produit acheté (coché dans la liste). */
  coche: boolean;
  quantite: number;
}

export interface ListeCourses {
  id: number;
  nom: string;
  /** Date ISO 8601. */
  dateCreation: string;
  archivee: boolean;
  /** Ticket d'origine, null pour une liste créée à la main. */
  ticketSourceId: number | null;
  lignes: LigneListe[];
}

/** Ce qu'envoie la boîte de dialogue de création. */
export interface NouvelleListe {
  nom: string;
  ticketSourceId: number | null;
  lignes: Pick<LigneListe, 'produitId' | 'nom' | 'quantite'>[];
}

export const NOM_LISTE_MAX = 80;

export function nombreCoches(liste: ListeCourses): number {
  return liste.lignes.filter((ligne) => ligne.coche).length;
}
