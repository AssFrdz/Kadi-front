import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BASE_API } from '../../shared/api';
import { NiveauDeConfiance } from '../prix/prix-api';

/** Types de la réponse de F3, calqués sur OuAcheterDto du back (module comparaison). */
export interface MagasinCompare {
  magasinId: number;
  magasin: string;
  prix: number;
  distanceKm: number;
  confiance: NiveauDeConfiance;
}

/** Un magasin gardé, comparé au plus proche ; gainNet est null si le déplacement n'est pas donné. */
export interface MagasinRetenu {
  magasin: MagasinCompare;
  economie: number;
  detourKm: number;
  economieParKm: number | null;
  gainNet: number | null;
}

/**
 * Un magasin écarté et la phrase qui l'explique. DOMINE : un témoin le bat sur les trois critères.
 * UNITE_DIFFERENTE : son prix est au kilo ou au litre quand les autres sont à la pièce ; il n'a pas de témoin.
 */
export interface MagasinEcarte {
  magasin: MagasinCompare;
  temoin: MagasinCompare | null;
  raison: string;
  motif: 'DOMINE' | 'UNITE_DIFFERENTE';
}

export interface ResultatOuAcheter {
  retenus: MagasinRetenu[];
  ecartes: MagasinEcarte[];
}

export type Deplacement =
  | { mode: 'AUCUN' }
  | { mode: 'PIED' }
  | { mode: 'VOITURE'; litresAux100Km: number; prixDuLitre: number };

export interface DemandeOuAcheter {
  produitId: number;
  latitude: number;
  longitude: number;
  rayonKm: number;
  deplacement: Deplacement;
}

/**
 * Seul endroit du front qui appelle l'API de F3.
 * Erreurs : 400 (position, rayon ou consommation invalides), 404 (produit inconnu), en problem+json.
 */
@Injectable({ providedIn: 'root' })
export class OuAcheterApi {
  private readonly http = inject(HttpClient);

  comparer(demande: DemandeOuAcheter): Observable<ResultatOuAcheter> {
    let params = new HttpParams()
      .set('latitude', demande.latitude)
      .set('longitude', demande.longitude)
      .set('rayonKm', demande.rayonKm);
    const deplacement = demande.deplacement;
    if (deplacement.mode === 'PIED') {
      params = params.set('deplacement', 'PIED');
    } else if (deplacement.mode === 'VOITURE') {
      params = params
        .set('deplacement', 'VOITURE')
        .set('litresAux100Km', deplacement.litresAux100Km)
        .set('prixDuLitre', deplacement.prixDuLitre);
    }
    return this.http.get<ResultatOuAcheter>(`${BASE_API}/produits/${demande.produitId}/ou-acheter`, {
      params,
    });
  }
}
