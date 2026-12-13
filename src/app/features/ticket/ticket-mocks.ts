import { Produit, Rapprochement, Ticket } from './ticket.model';

/** Données de démonstration F4, en attendant le branchement sur l'API. */

export const PRODUITS_MOCK: readonly Produit[] = [
  { id: 11, libelle: 'Coca-Cola Zero Sugar 1,5 L', marque: 'Coca-Cola', format: '1,5 L' },
  { id: 12, libelle: 'Pâtes Fusilli 500 g', marque: 'Panzani', format: '500 g' },
  { id: 13, libelle: 'Lait demi-écrémé 1 L', marque: 'Lactel', format: '1 L' },
  { id: 14, libelle: 'Bananes', marque: null, format: 'au kg' },
  { id: 15, libelle: 'Yaourt nature brassé 4 x 125 g', marque: 'Danone', format: '4 x 125 g' },
  { id: 16, libelle: 'Jus d’orange 100 % pur jus 1 L', marque: 'Tropicana', format: '1 L' },
  { id: 17, libelle: 'BN goûters chocolat x 16', marque: 'BN', format: '16 biscuits' },
  { id: 18, libelle: 'Biscuits fourrés chocolat 295 g', marque: 'Kadi', format: '295 g' },
  { id: 19, libelle: 'Mouchoirs étui x 15', marque: 'Lotus', format: '15 étuis' },
  { id: 20, libelle: 'Coca-Cola Zero Sugar 33 cl', marque: 'Coca-Cola', format: '33 cl' },
  { id: 21, libelle: 'Baguette tradition', marque: null, format: '250 g' },
  { id: 22, libelle: 'Pâte à tartiner Nutella 400 g', marque: 'Nutella', format: '400 g' },
];

const produit = (id: number): Produit => PRODUITS_MOCK.find((p) => p.id === id)!;

/** Ticket incohérent : le lait est lu « 185 » au lieu de 1,85. */
export const TICKET_A_CORRIGER: Ticket = {
  id: 1,
  nomMagasinLu: 'PROXI MARCHÉ RÉPUBLIQUE',
  acheteLe: '2026-12-11T18:42:00',
  numeroTicket: '0042-118-7731',
  totalImprime: 9.59,
  totalCalcule: 192.74,
  coherent: false,
  correction: { rang: 3, lu: '185', corrige: 1.85 },
  rangsSuspects: [],
  lignesNonReconnues: ['X3 PR0M0 ??', 'CARTE F1D 44l5', '%%RT 0,8'],
  lignes: [
    {
      rang: 1, libelle: 'COCA ZERO 15L', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,99', montant: 1.99,
      produitId: 11, produitLibelle: produit(11).libelle, score: 0.72, etat: 'A_VALIDER',
    },
    {
      rang: 2, libelle: 'PATES FUSILLI 500G', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '0,89', montant: 0.89,
      produitId: 12, produitLibelle: produit(12).libelle, score: 0.94, etat: 'RAPPROCHEE_AUTO',
    },
    {
      rang: 3, libelle: 'LAIT DEMI ECR 1L', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '185', montant: 185,
      produitId: 13, produitLibelle: produit(13).libelle, score: 0.91, etat: 'RAPPROCHEE_AUTO',
    },
    {
      rang: 4, libelle: 'BN CHOC X2', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '2,35', montant: 2.35,
      produitId: null, produitLibelle: null, score: 0.41, etat: 'INCONNUE',
    },
    {
      rang: 5, libelle: 'BANANES', quantite: 0.532, prixUnitaire: 1.99, remise: 0, montantLu: '1,06', montant: 1.06,
      produitId: 14, produitLibelle: produit(14).libelle, score: 1, etat: 'VALIDEE',
    },
    {
      rang: 6, libelle: 'YAOURT NAT X4', quantite: 1, prixUnitaire: null, remise: 0.3, montantLu: '1,45', montant: 1.45,
      produitId: 15, produitLibelle: produit(15).libelle, score: 0.88, etat: 'A_VALIDER',
    },
  ],
};

/** Ticket cohérent : la somme des lignes égale le total imprimé. */
export const TICKET_COHERENT: Ticket = {
  id: 2,
  nomMagasinLu: 'PROXI MARCHÉ RÉPUBLIQUE',
  acheteLe: '2026-12-04T10:15:00',
  numeroTicket: '0042-097-1204',
  totalImprime: 4.24,
  totalCalcule: 4.24,
  coherent: true,
  correction: null,
  rangsSuspects: [],
  lignesNonReconnues: [],
  lignes: [
    {
      rang: 1, libelle: 'JUS ORANG 1L', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '2,49', montant: 2.49,
      produitId: 16, produitLibelle: produit(16).libelle, score: 0.79, etat: 'A_VALIDER',
    },
    {
      rang: 2, libelle: 'MOUCHOIRS X15', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,75', montant: 1.75,
      produitId: null, produitLibelle: null, score: 0.33, etat: 'INCONNUE',
    },
  ],
};

/** Ticket de la semaine passée, entièrement exploitable pour recréer une liste. */
export const TICKET_SEMAINE: Ticket = {
  id: 3,
  nomMagasinLu: 'MARCHÉ DES HALLES',
  acheteLe: '2026-12-12T17:05:00',
  numeroTicket: '0107-221-0912',
  totalImprime: 12.67,
  totalCalcule: 12.67,
  coherent: true,
  correction: null,
  rangsSuspects: [],
  lignesNonReconnues: [],
  lignes: [
    {
      rang: 1, libelle: 'LAIT DEMI ECR 1L', quantite: 2, prixUnitaire: 1.05, remise: 0, montantLu: '2,10', montant: 2.1,
      produitId: 13, produitLibelle: produit(13).libelle, score: 0.93, etat: 'RAPPROCHEE_AUTO',
    },
    {
      rang: 2, libelle: 'BAGUETTE TRADI', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,30', montant: 1.3,
      produitId: 21, produitLibelle: produit(21).libelle, score: 0.9, etat: 'RAPPROCHEE_AUTO',
    },
    {
      rang: 3, libelle: 'COCA ZERO 15L', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,99', montant: 1.99,
      produitId: 11, produitLibelle: produit(11).libelle, score: 1, etat: 'VALIDEE',
    },
    {
      rang: 4, libelle: 'NUTELLA 400G', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '3,89', montant: 3.89,
      produitId: 22, produitLibelle: produit(22).libelle, score: 0.95, etat: 'RAPPROCHEE_AUTO',
    },
    {
      rang: 5, libelle: 'BN CHOC X2', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '2,35', montant: 2.35,
      produitId: 17, produitLibelle: produit(17).libelle, score: 1, etat: 'VALIDEE',
    },
    {
      rang: 6, libelle: 'SAC CABAS', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,04', montant: 1.04,
      produitId: null, produitLibelle: null, score: 0.12, etat: 'INCONNUE',
    },
  ],
};

export const RAPPROCHEMENTS_MOCK: readonly Rapprochement[] = [
  { ligneId: 101, ticketId: 1, enseigne: 'Proxi', libelleOcr: 'COCA ZERO 15L', produitPropose: produit(11), score: 0.72, etat: 'A_VALIDER' },
  { ligneId: 106, ticketId: 1, enseigne: 'Proxi', libelleOcr: 'YAOURT NAT X4', produitPropose: produit(15), score: 0.88, etat: 'A_VALIDER' },
  { ligneId: 201, ticketId: 2, enseigne: 'Proxi', libelleOcr: 'JUS ORANG 1L', produitPropose: produit(16), score: 0.79, etat: 'A_VALIDER' },
  { ligneId: 104, ticketId: 1, enseigne: 'Proxi', libelleOcr: 'BN CHOC X2', produitPropose: null, score: 0.41, etat: 'INCONNUE' },
  { ligneId: 202, ticketId: 2, enseigne: 'Proxi', libelleOcr: 'MOUCHOIRS X15', produitPropose: null, score: 0.33, etat: 'INCONNUE' },
];
