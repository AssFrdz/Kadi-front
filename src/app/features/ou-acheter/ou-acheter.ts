import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProduitsApi, ProduitTrouve } from '../../core/api/produits-api';
import { ChampDeRecherche } from '../../shared/champ-de-recherche/champ-de-recherche';
import { NIVEAUX, prixEnEuros } from '../../shared/prix/libelles';
import { NiveauDeConfiance } from '../prix/prix-api';
import { Deplacement, OuAcheterApi, ResultatOuAcheter } from './ou-acheter-api';

/** La position de Karim, à Clichy : celle du jeu de démonstration. */
const POSITION_DEMO = { latitude: 48.904, longitude: 2.306 };

interface Position {
  latitude: number;
  longitude: number;
  source: 'appareil' | 'demo';
}

type Etat =
  | { nom: 'attente' }
  | { nom: 'chargement' }
  | { nom: 'trouve'; resultat: ResultatOuAcheter }
  | { nom: 'erreur'; message: string };

/**
 * F3 : « Où acheter ce produit ». Pour un produit et une position, Kadi garde les magasins du rayon
 * qu'aucun autre ne bat à la fois sur le prix, la distance et la confiance du prix, et dit pour
 * chaque magasin écarté lequel le bat. Tout le calcul est fait par le back.
 */
@Component({
  selector: 'app-ou-acheter',
  imports: [ChampDeRecherche],
  templateUrl: './ou-acheter.html',
  styleUrls: ['../prix/mise-en-page.css', './ou-acheter.css'],
})
export class OuAcheter {
  private readonly api = inject(OuAcheterApi);
  private readonly produits = inject(ProduitsApi);

  protected readonly etat = signal<Etat>({ nom: 'attente' });
  protected readonly produit = signal<{ id: number; libelle: string } | null>(null);
  protected readonly position = signal<Position | null>(null);
  protected readonly localisation = signal<'libre' | 'en-cours' | 'refusee'>('libre');
  protected readonly rayonKm = signal(5);
  protected readonly mode = signal<Deplacement['mode']>('AUCUN');
  protected readonly litresAux100Km = signal(6);
  protected readonly prixDuLitre = signal(2);
  protected readonly rayons = [2, 5, 10, 20];

  protected readonly rechercherProduits = (texte: string) => this.produits.rechercher(texte);
  protected readonly afficherProduit = (produit: ProduitTrouve) => produit.libelle;

  constructor() {
    // Ouvert depuis « Prix d'un produit » : le produit est déjà choisi.
    const parametres = inject(ActivatedRoute).snapshot.queryParamMap;
    const id = Number(parametres.get('produit'));
    if (Number.isInteger(id) && id > 0) {
      this.produit.set({ id, libelle: parametres.get('libelle') ?? 'Produit choisi' });
    }
  }

  protected choisirProduit(produit: ProduitTrouve): void {
    this.produit.set({ id: produit.id, libelle: produit.libelle });
    this.comparer();
  }

  /** La position de l'appareil, si l'utilisateur l'accepte ; sinon il peut prendre celle de la démo. */
  protected meLocaliser(): void {
    if (!('geolocation' in navigator)) {
      this.localisation.set('refusee');
      return;
    }
    this.localisation.set('en-cours');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        this.localisation.set('libre');
        this.position.set({ latitude: p.coords.latitude, longitude: p.coords.longitude, source: 'appareil' });
        this.comparer();
      },
      () => this.localisation.set('refusee'),
      { timeout: 10_000 },
    );
  }

  protected positionDeDemo(): void {
    this.localisation.set('libre');
    this.position.set({ ...POSITION_DEMO, source: 'demo' });
    this.comparer();
  }

  protected changerRayon(valeur: string): void {
    this.rayonKm.set(Number(valeur));
    this.comparer();
  }

  protected changerMode(mode: Deplacement['mode']): void {
    this.mode.set(mode);
    this.comparer();
  }

  protected changerConsommation(valeur: string): void {
    this.litresAux100Km.set(Number(valeur));
    this.comparer();
  }

  protected changerPrixDuLitre(valeur: string): void {
    this.prixDuLitre.set(Number(valeur));
    this.comparer();
  }

  protected resultat(): ResultatOuAcheter | null {
    const etat = this.etat();
    return etat.nom === 'trouve' ? etat.resultat : null;
  }

  protected messageErreur(): string {
    const etat = this.etat();
    return etat.nom === 'erreur' ? etat.message : '';
  }

  protected euros(montant: number): string {
    return prixEnEuros(montant);
  }

  protected km(distance: number): string {
    return `${distance.toLocaleString('fr-FR')} km`;
  }

  protected coordonnee(valeur: number): string {
    return valeur.toLocaleString('fr-FR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  protected niveau(confiance: NiveauDeConfiance) {
    return NIVEAUX[confiance];
  }

  protected points(confiance: NiveauDeConfiance): string {
    const pleins = NIVEAUX[confiance].points;
    return '●'.repeat(pleins) + '○'.repeat(3 - pleins);
  }

  /** On n'appelle le back qu'une fois le produit ET la position connus. */
  private comparer(): void {
    const produit = this.produit();
    const position = this.position();
    if (!produit || !position) {
      return;
    }
    this.etat.set({ nom: 'chargement' });
    this.api
      .comparer({
        produitId: produit.id,
        latitude: position.latitude,
        longitude: position.longitude,
        rayonKm: this.rayonKm(),
        deplacement: this.deplacement(),
      })
      .subscribe({
        next: (resultat) => this.etat.set({ nom: 'trouve', resultat }),
        error: (erreur: HttpErrorResponse) => this.etat.set({ nom: 'erreur', message: OuAcheter.message(erreur) }),
      });
  }

  private deplacement(): Deplacement {
    switch (this.mode()) {
      case 'PIED':
        return { mode: 'PIED' };
      case 'VOITURE':
        return { mode: 'VOITURE', litresAux100Km: this.litresAux100Km(), prixDuLitre: this.prixDuLitre() };
      default:
        return { mode: 'AUCUN' };
    }
  }

  private static message(erreur: HttpErrorResponse): string {
    if (erreur.status === 0) {
      return 'Le serveur de Kadi ne répond pas. Réessayez dans un instant.';
    }
    return erreur.error?.detail ?? 'Une erreur est survenue.';
  }
}
