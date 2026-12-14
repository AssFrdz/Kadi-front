import { EtatRapprochement, LigneTicket, Ticket, TicketHistorique } from './ticket.model';

/*
 * Réponses du module `ticket` du back, telles qu'elles arrivent en JSON, et leur conversion vers le modèle
 * des écrans. Les BigDecimal arrivent en nombres, les LocalDateTime en texte ISO (« 2026-12-12T17:05:00 »).
 */

interface LigneDto {
  rang: number;
  libelle: string;
  quantite: number;
  prixUnitaire: number | null;
  remise: number | null;
  montantLu: string;
  montant: number | null;
  produitId: number | null;
  produitLibelle: string | null;
  score: number | null;
  etat: EtatRapprochement;
}

/** POST /tickets (TicketImporteReponse). */
export interface TicketImporteDto {
  id: number;
  magasin: { id: number; nom: string } | null;
  prixPartages: boolean;
  message: string | null;
  nomMagasinLu: string | null;
  acheteLe: string | null;
  numeroTicket: string | null;
  totalImprime: number | null;
  totalCalcule: number;
  coherent: boolean;
  correction: { rang: number; lu: string; corrige: number } | null;
  rangsSuspects: number[];
  lignesNonReconnues: string[];
  lignes: LigneDto[];
}

/** GET /tickets (TicketResume). */
export interface TicketResumeDto {
  id: number;
  magasinId: number | null;
  magasinNom: string | null;
  acheteLe: string | null;
  total: number;
  nombreLignes: number;
  /** Lignes A_VALIDER ou INCONNUE. */
  aValider: number;
  reutiliserPrix: boolean;
  reutiliserCatalogue: boolean;
  importeLe: string;
}

/** GET /tickets/{id} (TicketDetail). */
export interface TicketDetailDto {
  ticket: TicketResumeDto;
  lignes: LigneDto[];
}

function ligne(dto: LigneDto): LigneTicket {
  return { ...dto, remise: dto.remise ?? 0, score: dto.score ?? 0 };
}

function arrondi(valeur: number): number {
  return Math.round(valeur * 100) / 100;
}

export function depuisImport(dto: TicketImporteDto): Ticket {
  return {
    id: dto.id,
    nomMagasinLu: dto.magasin?.nom ?? dto.nomMagasinLu,
    acheteLe: dto.acheteLe,
    numeroTicket: dto.numeroTicket,
    totalImprime: dto.totalImprime,
    totalCalcule: dto.totalCalcule,
    coherent: dto.coherent,
    correction: dto.correction,
    rangsSuspects: dto.rangsSuspects,
    lignesNonReconnues: dto.lignesNonReconnues,
    lignes: dto.lignes.map(ligne),
    message: dto.message,
  };
}

/**
 * Le détail enregistré ne garde ni la correction proposée, ni les lignes suspectes, ni le numéro du ticket :
 * ils valent null ou vide. Le total enregistré est le total imprimé (à défaut, la somme des lignes).
 */
export function depuisDetail(dto: TicketDetailDto): Ticket {
  const lignes = dto.lignes.map(ligne);
  const totalCalcule = arrondi(lignes.reduce((somme, l) => somme + (l.montant ?? 0), 0));
  return {
    id: dto.ticket.id,
    nomMagasinLu: dto.ticket.magasinNom,
    acheteLe: dto.ticket.acheteLe,
    numeroTicket: null,
    totalImprime: dto.ticket.total,
    totalCalcule,
    coherent: arrondi(dto.ticket.total) === totalCalcule,
    correction: null,
    rangsSuspects: [],
    lignesNonReconnues: [],
    lignes,
  };
}

/** Résumé pour l'historique, calculé sur le ticket complet pour compter les produits reconnus. */
export function resumer(ticket: Ticket): TicketHistorique {
  return {
    id: ticket.id,
    enseigne: ticket.nomMagasinLu,
    acheteLe: ticket.acheteLe,
    total: ticket.totalImprime ?? ticket.totalCalcule,
    nombreArticles: ticket.lignes.length,
    nombreProduitsReconnus: ticket.lignes.filter((l) => l.produitId !== null).length,
  };
}
