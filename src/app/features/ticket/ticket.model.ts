/**
 * Modèle F4 (import de tickets), calqué sur les réponses du module `ticket` du back
 * (TicketImporteReponse, EtatRapprochement, ModererRapprochement).
 * Les BigDecimal du back arrivent en nombres ; une valeur absente vaut null.
 */

/** État d'une ligne de ticket vis-à-vis du catalogue. */
export type EtatRapprochement = 'RAPPROCHEE_AUTO' | 'A_VALIDER' | 'INCONNUE' | 'VALIDEE';

export const LIBELLES_ETAT: Readonly<Record<EtatRapprochement, string>> = {
  RAPPROCHEE_AUTO: 'Reconnu',
  VALIDEE: 'Validé',
  A_VALIDER: 'À valider',
  INCONNUE: 'Inconnu',
};

/** Produit du catalogue, tel que proposé ou associé à une ligne. */
export interface Produit {
  id: number;
  libelle: string;
  marque: string | null;
  format: string | null;
}

/** Montant mal lu, corrigé pour que la somme des lignes retombe sur le total imprimé (185 → 1,85). */
export interface Correction {
  /** Rang de la ligne corrigée, à partir de 1. */
  rang: number;
  /** Texte lu par l'OCR, par exemple « 185 ». */
  lu: string;
  /** Montant retenu, par exemple 1.85. */
  corrige: number;
}

/** Une ligne d'article du ticket, avec son rapprochement catalogue. */
export interface LigneTicket {
  rang: number;
  /** Libellé brut lu sur le ticket : « COCA ZERO 15L ». */
  libelle: string;
  /** Quantité achetée : 2 pour « 2 x 1,05 », 0.532 pour un produit pesé. */
  quantite: number;
  prixUnitaire: number | null;
  remise: number;
  /** Montant tel que lu, avec son texte d'origine. */
  montantLu: string;
  /** Montant interprété ; null s'il est illisible. */
  montant: number | null;
  produitId: number | null;
  produitLibelle: string | null;
  /** Score de ressemblance entre 0 et 1. */
  score: number;
  etat: EtatRapprochement;
}

/** Résultat de l'analyse d'un ticket importé. */
export interface Ticket {
  id: number;
  nomMagasinLu: string | null;
  /** Date ISO 8601 locale (LocalDateTime côté back). */
  acheteLe: string | null;
  numeroTicket: string | null;
  totalImprime: number | null;
  totalCalcule: number;
  coherent: boolean;
  correction: Correction | null;
  rangsSuspects: number[];
  lignesNonReconnues: string[];
  lignes: LigneTicket[];
  /** Explication du back quand le magasin n'a pas été reconnu (prix non partagés) ; null sinon. */
  message?: string | null;
}

/** Ligne soumise à l'administrateur (onglets « À valider » et « Produits inconnus »). */
export interface Rapprochement {
  ligneId: number;
  ticketId: number;
  enseigne: string;
  libelleOcr: string;
  /** Produit proposé ; null pour une ligne INCONNUE. */
  produitPropose: Produit | null;
  score: number;
  etat: EtatRapprochement;
}

/** Ce que l'utilisateur envoie pour importer un ticket. */
export interface DemandeImportTicket {
  fichier: File;
  reutiliserPrix: boolean;
  reutiliserCatalogue: boolean;
}

/** Produit créé par l'administrateur à partir d'une ligne inconnue. */
export interface NouveauProduit {
  libelle: string;
  marque: string | null;
  format: string | null;
}

/** Formats acceptés par POST /tickets : photo PNG ou JPEG, ou texte du ticket. */
export const TYPES_ACCEPTES: readonly string[] = ['image/png', 'image/jpeg', 'text/plain'];
export const TAILLE_MAX_OCTETS = 10 * 1024 * 1024;

/** Vérifie le fichier avant l'envoi ; renvoie le message d'erreur à afficher, ou null s'il est recevable. */
export function verifierFichier(fichier: File): string | null {
  if (!TYPES_ACCEPTES.includes(fichier.type)) {
    return 'Format non supporté : choisis une photo (PNG ou JPEG) ou un fichier texte (.txt).';
  }
  if (fichier.size === 0) {
    return 'Ce fichier est vide : choisis une photo ou le texte d’un ticket.';
  }
  if (fichier.size > TAILLE_MAX_OCTETS) {
    return 'La photo dépasse 10 Mo : réduis sa taille avant de l’importer.';
  }
  return null;
}

/** Résumé d'un ticket importé, pour l'historique d'achats (/historique). */
export interface TicketHistorique {
  id: number;
  enseigne: string | null;
  acheteLe: string | null;
  /** Total imprimé, à défaut le total calculé. */
  total: number | null;
  nombreArticles: number;
  /** Articles rattachés à un produit du catalogue : seuls eux peuvent alimenter une liste. */
  nombreProduitsReconnus: number;
}

/** Produit du catalogue acheté sur un ticket, regroupé s'il apparaît sur plusieurs lignes. */
export interface ProduitAchete {
  produitId: number;
  nom: string;
  /** Nombre d'unités à racheter : 1 pour un produit pesé. */
  quantite: number;
}

/**
 * Article lu sur le ticket mais rattaché à aucun produit du catalogue (ligne INCONNUE). L'utilisateur peut le
 * conserver comme besoin personnalisé, comme une saisie inconnue de « Ma liste » (F1).
 */
export interface ArticleInconnu {
  rang: number;
  /** Libellé lu sur le ticket : « BN CHOC X2 ». */
  libelle: string;
}

/** Ce qu'un ticket permet de reprendre dans une liste. */
export interface ContenuTicket {
  produits: ProduitAchete[];
  inconnus: ArticleInconnu[];
}

/** Réponse de POST /tickets/{id}/besoins-personnalises : un besoin par ligne conservée. */
export interface BesoinConserve {
  rang: number;
  besoinId: number;
  libelle: string;
}

/** Produit le plus souvent racheté, sur tout l'historique d'achats. */
export interface ProduitFrequent {
  produitId: number;
  nom: string;
  /** Nombre de tickets sur lesquels il apparaît. */
  nombreAchats: number;
  /** Date ISO du dernier achat. */
  dernierAchat: string | null;
}
