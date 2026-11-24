import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BASE_API } from '../../shared/api';

/** Types des réponses de l'API du prix fiable (F2), calqués sur les DTO du back (module prix). */
export type UniteDePrix = 'PIECE' | 'KILOGRAMME' | 'LITRE';
export type TypeDePreuve =
  'TICKET' | 'EXPORT_FIDELITE' | 'IMPORT_ENSEIGNE' | 'ETIQUETTE' | 'SAISIE';
export type NiveauDeConfiance = 'ELEVEE' | 'MOYENNE' | 'FAIBLE';
export type MotifExclusion =
  'EN_PROMOTION' | 'TROP_ANCIEN' | 'UNITE_INCOMPATIBLE' | 'DOUBLON' | 'ABERRANT';
export type StatutDeSaisie = 'NORMAL' | 'INHABITUEL' | 'SANS_REFERENCE';

export interface Releve {
  id: number | null;
  prix: number;
  unite: UniteDePrix;
  releveLe: string;
  preuve: TypeDePreuve;
  enPromotion: boolean;
}

export interface ReleveEcarte {
  releve: Releve;
  motif: MotifExclusion;
}

export interface PrixDeReference {
  prix: number;
  unite: UniteDePrix;
  confiance: { score: number; niveau: NiveauDeConfiance };
  niveauDeCalcul: 'MAGASIN' | 'ENSEIGNE';
  retenus: Releve[];
  ecartes: ReleveEcarte[];
}

/** Le verdict du contrôle de saisie : dans la réponse 201, ou dans l'erreur 422 d'un prix inhabituel. */
export interface ControleDeSaisie {
  statut: StatutDeSaisie;
  reference: number | null;
  scoreZ: number | null;
  ecartPourcent: number | null;
  demandeConfirmation: boolean;
}

/** Le corps de POST /releves ; les champs facultatifs prennent leur valeur par défaut côté back. */
export interface SaisieReleve {
  produitId: number;
  magasinId: number;
  prix: number;
  contributeur: string;
  unite?: UniteDePrix;
  preuve?: TypeDePreuve;
  enPromotion?: boolean;
  confirmerMalgreAlerte?: boolean;
}

export interface ReleveEnregistre {
  releve: Releve;
  controle: ControleDeSaisie;
}

export interface ProduitTrouve {
  id: number;
  libelle: string;
  codeBarres: string | null;
}

export interface MagasinTrouve {
  id: number;
  nom: string;
  enseigne: string;
}

/**
 * Seul endroit du front qui appelle l'API du module prix.
 * Les erreurs restent des erreurs HTTP, traitées par les écrans : 404 (aucun prix, ou produit inconnu),
 * 400 (saisie invalide), 422 (prix inhabituel non confirmé, avec le contrôle dans le corps).
 * La recherche de produits et de magasins est provisoire : celle du catalogue (F1) la remplacera.
 */
@Injectable({ providedIn: 'root' })
export class PrixApi {
  private readonly http = inject(HttpClient);

  prixDeReference(produitId: number, magasinId: number): Observable<PrixDeReference> {
    return this.http.get<PrixDeReference>(
      `${BASE_API}/produits/${produitId}/magasins/${magasinId}/prix-de-reference`,
    );
  }

  saisir(saisie: SaisieReleve): Observable<ReleveEnregistre> {
    return this.http.post<ReleveEnregistre>(`${BASE_API}/releves`, saisie);
  }

  rechercherProduits(texte: string): Observable<ProduitTrouve[]> {
    return this.http.get<ProduitTrouve[]>(`${BASE_API}/produits`, {
      params: new HttpParams().set('recherche', texte),
    });
  }

  rechercherMagasins(texte: string): Observable<MagasinTrouve[]> {
    return this.http.get<MagasinTrouve[]>(`${BASE_API}/magasins`, {
      params: new HttpParams().set('recherche', texte),
    });
  }
}
