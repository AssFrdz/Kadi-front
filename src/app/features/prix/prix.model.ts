/**
 * Prix fiables (F2), tels que les calcule le module `prix` du back :
 * médiane pondérée des relevés récents, avec un niveau de confiance (NiveauDeConfiance).
 */
export type NiveauConfiance = 'ELEVEE' | 'MOYENNE' | 'FAIBLE';
export type UnitePrix = 'PIECE' | 'KILOGRAMME' | 'LITRE';
/** D'où vient le dernier relevé qui a fait bouger le prix (TypeDePreuve). */
export type SourceReleve = 'TICKET' | 'ETIQUETTE' | 'SAISIE' | 'IMPORT_ENSEIGNE';

export const LIBELLES_CONFIANCE: Readonly<Record<NiveauConfiance, string>> = {
  ELEVEE: 'Confiance élevée',
  MOYENNE: 'Confiance moyenne',
  FAIBLE: 'Confiance faible',
};

export const LIBELLES_SOURCE: Readonly<Record<SourceReleve, string>> = {
  TICKET: 'ticket importé',
  ETIQUETTE: 'étiquette',
  SAISIE: 'saisie',
  IMPORT_ENSEIGNE: 'import enseigne',
};

export const SUFFIXES_UNITE: Readonly<Record<UnitePrix, string>> = {
  PIECE: '',
  KILOGRAMME: ' / kg',
  LITRE: ' / L',
};

/** Un prix de référence qui vient de changer. */
export interface PrixRecent {
  produitId: number;
  produit: string;
  magasin: string;
  prix: number;
  /** Prix de référence précédent ; null pour un premier prix connu. */
  prixPrecedent: number | null;
  unite: UnitePrix;
  confiance: NiveauConfiance;
  source: SourceReleve;
  /** Date ISO 8601 de la mise à jour. */
  misAJourLe: string;
}
