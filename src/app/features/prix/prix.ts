import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChampDeRecherche } from '../../shared/champ-de-recherche/champ-de-recherche';
import { BadgeConfiance } from '../../shared/prix/badge-confiance';
import { DetailReleves } from '../../shared/prix/detail-releves';
import { ProduitsApi, ProduitTrouve } from '../../core/api/produits-api';
import { prixEnEuros } from '../../shared/prix/libelles';
import { MagasinTrouve, PrixApi, PrixDeReference } from './prix-api';

/** Ce que l'écran montre sous les deux champs. */
type Etat =
  | { nom: 'attente' }
  | { nom: 'chargement' }
  | { nom: 'trouve'; prix: PrixDeReference }
  | { nom: 'aucun' }
  | { nom: 'erreur'; message: string };

/**
 * F2 : « Prix d'un produit ». On choisit un produit et un magasin, et Kadi affiche le prix de référence,
 * sa confiance et le détail des relevés ; ou dit honnêtement qu'il n'a pas encore de prix.
 */
@Component({
  selector: 'app-prix',
  imports: [ChampDeRecherche, BadgeConfiance, DetailReleves, RouterLink],
  templateUrl: './prix.html',
  styleUrl: './mise-en-page.css',
})
export class Prix {
  private readonly api = inject(PrixApi);
  private readonly produits = inject(ProduitsApi);

  protected readonly etat = signal<Etat>({ nom: 'attente' });
  private produit: ProduitTrouve | null = null;
  private magasin: MagasinTrouve | null = null;

  protected readonly rechercherProduits = (texte: string) => this.produits.rechercher(texte);
  protected readonly afficherProduit = (produit: ProduitTrouve) => produit.libelle;
  protected readonly rechercherMagasins = (texte: string) => this.api.rechercherMagasins(texte);
  protected readonly afficherMagasin = (magasin: MagasinTrouve) =>
    `${magasin.nom} · ${magasin.enseigne}`;

  /** Le produit choisi, pour ouvrir « Où acheter » (F3) sans le chercher une seconde fois. */
  protected readonly produitChoisi = signal<ProduitTrouve | null>(null);

  protected choisirProduit(produit: ProduitTrouve): void {
    this.produit = produit;
    this.produitChoisi.set(produit);
    this.chargerSiPret();
  }

  protected choisirMagasin(magasin: MagasinTrouve): void {
    this.magasin = magasin;
    this.chargerSiPret();
  }

  protected prixTrouve(): PrixDeReference | null {
    const etat = this.etat();
    return etat.nom === 'trouve' ? etat.prix : null;
  }

  protected messageErreur(): string {
    const etat = this.etat();
    return etat.nom === 'erreur' ? etat.message : '';
  }

  protected euros(prix: PrixDeReference): string {
    return prixEnEuros(prix.prix, prix.unite);
  }

  /** Le prix n'a de sens qu'avec les deux : on n'appelle l'API qu'une fois le produit ET le magasin choisis. */
  private chargerSiPret(): void {
    if (!this.produit || !this.magasin) {
      return;
    }
    this.etat.set({ nom: 'chargement' });
    this.api.prixDeReference(this.produit.id, this.magasin.id).subscribe({
      next: (prix) => this.etat.set({ nom: 'trouve', prix }),
      error: (erreur: HttpErrorResponse) => this.etat.set(Prix.etatDErreur(erreur)),
    });
  }

  /** Un 404 « Pas encore de prix connu » n'est pas une panne : c'est une réponse honnête du back. */
  private static etatDErreur(erreur: HttpErrorResponse): Etat {
    if (erreur.status === 404 && erreur.error?.title === 'Pas encore de prix connu') {
      return { nom: 'aucun' };
    }
    if (erreur.status === 0) {
      return {
        nom: 'erreur',
        message: 'Le serveur de Kadi ne répond pas. Réessayez dans un instant.',
      };
    }
    return { nom: 'erreur', message: erreur.error?.detail ?? 'Une erreur est survenue.' };
  }
}
