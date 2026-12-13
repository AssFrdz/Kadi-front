/** Listes de courses, recréées notamment à partir des tickets importés. */

export interface LigneListe {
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
  lignes: Pick<LigneListe, 'produitId' | 'besoinPersonnelId' | 'nom' | 'quantite'>[];
}

export const NOM_LISTE_MAX = 80;

/** Identifie une ligne dans sa liste : un produit et un besoin personnalisé peuvent avoir le même numéro. */
export function cleLigne(ligne: Pick<LigneListe, 'produitId' | 'besoinPersonnelId'>): string {
  return ligne.besoinPersonnelId != null ? `besoin-${ligne.besoinPersonnelId}` : `produit-${ligne.produitId}`;
}

export function nombreCoches(liste: ListeCourses): number {
  return liste.lignes.filter((ligne) => ligne.coche).length;
}
