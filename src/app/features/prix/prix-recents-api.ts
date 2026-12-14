import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { PrixRecent } from './prix.model';

const LATENCE_MS = 400;

/** Prix de démonstration, sur les produits des tickets simulés. */
const PRIX_MOCK: readonly PrixRecent[] = [
  { produitId: 13, produit: 'Lait demi-écrémé 1 L', magasin: 'Marché des Halles', prix: 1.15, prixPrecedent: 1.19, unite: 'PIECE', confiance: 'ELEVEE', source: 'TICKET', misAJourLe: '2026-12-12T17:05:00' },
  { produitId: 22, produit: 'Pâte à tartiner Nutella 400 g', magasin: 'Marché des Halles', prix: 3.49, prixPrecedent: 3.29, unite: 'PIECE', confiance: 'MOYENNE', source: 'TICKET', misAJourLe: '2026-12-12T17:05:00' },
  { produitId: 11, produit: 'Coca-Cola Zero Sugar 1,5 L', magasin: 'Proxi Marché République', prix: 2.1, prixPrecedent: 2.1, unite: 'PIECE', confiance: 'ELEVEE', source: 'TICKET', misAJourLe: '2026-12-11T18:42:00' },
  { produitId: 14, produit: 'Bananes', magasin: 'Proxi Marché République', prix: 1.99, prixPrecedent: 2.15, unite: 'KILOGRAMME', confiance: 'MOYENNE', source: 'ETIQUETTE', misAJourLe: '2026-12-10T09:20:00' },
  { produitId: 21, produit: 'Baguette tradition', magasin: 'Marché des Halles', prix: 1.3, prixPrecedent: null, unite: 'PIECE', confiance: 'FAIBLE', source: 'SAISIE', misAJourLe: '2026-12-09T08:05:00' },
  { produitId: 17, produit: 'BN goûters chocolat x 16', magasin: 'Marché des Halles', prix: 2.75, prixPrecedent: 2.89, unite: 'PIECE', confiance: 'ELEVEE', source: 'IMPORT_ENSEIGNE', misAJourLe: '2026-12-07T06:00:00' },
  { produitId: 16, produit: 'Jus d’orange 100 % pur jus 1 L', magasin: 'Proxi Marché République', prix: 2.45, prixPrecedent: 2.39, unite: 'PIECE', confiance: 'MOYENNE', source: 'TICKET', misAJourLe: '2026-12-04T10:15:00' },
];

/**
 * Prix fiables récemment mis à jour, simulés en mémoire.
 * Le back expose déjà le prix de référence d'un produit dans un magasin
 * (GET /produits/{id}/magasins/{id}/prix-de-reference) ; la liste des dernières mises à jour reste à créer.
 */
@Injectable({ providedIn: 'root' })
export class PrixRecentsApiService {
  /** GET /prix/recents?limite= : du plus récent au plus ancien. */
  getPrixRecents(limite?: number): Observable<PrixRecent[]> {
    const recents = [...PRIX_MOCK].sort((a, b) => b.misAJourLe.localeCompare(a.misAJourLe));
    return of(structuredClone(limite === undefined ? recents : recents.slice(0, limite))).pipe(delay(LATENCE_MS));
  }
}

/** Variation en euros depuis le prix précédent, arrondie au centime ; null sans prix précédent. */
export function variation(prix: PrixRecent): number | null {
  return prix.prixPrecedent === null ? null : Math.round((prix.prix - prix.prixPrecedent) * 100) / 100;
}
