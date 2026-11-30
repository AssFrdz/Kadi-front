import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProduitsApi, ProduitTrouve } from '../../core/api/produits-api';
import { ChampDeRecherche } from '../../shared/champ-de-recherche/champ-de-recherche';
import { prixEnEuros } from '../../shared/prix/libelles';
import { contributeurAnonyme } from './contributeur';
import { ControleDeSaisie, MagasinTrouve, PrixApi, SaisieReleve, TypeDePreuve } from './prix-api';

/** Ce que l'écran montre après l'envoi. */
type Etat =
  | { nom: 'saisie' }
  | { nom: 'envoi' }
  | { nom: 'enregistre'; controle: ControleDeSaisie }
  | { nom: 'inhabituel'; controle: ControleDeSaisie }
  | { nom: 'erreur'; message: string };

/**
 * F2 : « Ajouter un prix ». Le back contrôle la saisie : un prix proche des relevés connus est enregistré,
 * un prix inhabituel (422) n'est enregistré qu'après confirmation (scénario de Karim, dossier section 03).
 */
@Component({
  selector: 'app-ajouter-prix',
  imports: [ChampDeRecherche, RouterLink],
  templateUrl: './ajouter-prix.html',
  styleUrls: ['./mise-en-page.css', './ajouter-prix.css'],
})
export class AjouterPrix {
  private readonly api = inject(PrixApi);
  private readonly produits = inject(ProduitsApi);

  protected readonly produit = signal<ProduitTrouve | null>(null);
  protected readonly magasin = signal<MagasinTrouve | null>(null);
  protected readonly prix = signal<number | null>(null);
  protected readonly preuve = signal<TypeDePreuve>('SAISIE');
  protected readonly enPromotion = signal(false);
  protected readonly etat = signal<Etat>({ nom: 'saisie' });

  protected readonly pret = computed(
    () => !!this.produit() && !!this.magasin() && (this.prix() ?? 0) > 0,
  );

  protected readonly rechercherProduits = (texte: string) => this.produits.rechercher(texte);
  protected readonly afficherProduit = (produit: ProduitTrouve) => produit.libelle;
  protected readonly rechercherMagasins = (texte: string) => this.api.rechercherMagasins(texte);
  protected readonly afficherMagasin = (magasin: MagasinTrouve) =>
    `${magasin.nom} · ${magasin.enseigne}`;

  protected lirePrix(texte: string): void {
    const valeur = Number.parseFloat(texte.replace(',', '.'));
    this.prix.set(Number.isFinite(valeur) ? Math.round(valeur * 100) / 100 : null);
    // modifier le prix efface l'alerte ou le message précédents
    this.etat.set({ nom: 'saisie' });
  }

  /** Premier envoi : confirmer = false. « Confirmer quand même » renvoie la même saisie avec confirmer = true. */
  protected envoyer(confirmer: boolean): void {
    const produit = this.produit();
    const magasin = this.magasin();
    const prix = this.prix();
    if (!produit || !magasin || prix === null || prix <= 0) {
      return;
    }
    const saisie: SaisieReleve = {
      produitId: produit.id,
      magasinId: magasin.id,
      prix,
      preuve: this.preuve(),
      enPromotion: this.enPromotion(),
      contributeur: contributeurAnonyme(),
      confirmerMalgreAlerte: confirmer,
    };
    this.etat.set({ nom: 'envoi' });
    this.api.saisir(saisie).subscribe({
      next: (reponse) => this.etat.set({ nom: 'enregistre', controle: reponse.controle }),
      error: (erreur: HttpErrorResponse) => this.etat.set(AjouterPrix.etatDErreur(erreur)),
    });
  }

  protected corriger(champPrix: HTMLInputElement): void {
    this.etat.set({ nom: 'saisie' });
    champPrix.focus();
    champPrix.select();
  }

  protected controleAffiche(): ControleDeSaisie | null {
    const etat = this.etat();
    return etat.nom === 'enregistre' || etat.nom === 'inhabituel' ? etat.controle : null;
  }

  protected messageEnregistre(): string {
    return this.controleAffiche()?.statut === 'SANS_REFERENCE'
      ? 'Merci, prix enregistré. C’est l’un des premiers prix connus pour ce produit ici.'
      : 'Merci, prix enregistré.';
  }

  protected ecart(): string {
    const ecart = this.controleAffiche()?.ecartPourcent ?? 0;
    return `${ecart > 0 ? '+' : '−'}${Math.abs(Math.round(ecart))} %`;
  }

  protected messageErreur(): string {
    const etat = this.etat();
    return etat.nom === 'erreur' ? etat.message : '';
  }

  protected euros(valeur: number | null | undefined): string {
    return valeur === null || valeur === undefined ? '' : prixEnEuros(valeur);
  }

  private static etatDErreur(erreur: HttpErrorResponse): Etat {
    if (erreur.status === 422 && erreur.error?.controle) {
      return { nom: 'inhabituel', controle: erreur.error.controle };
    }
    if (erreur.status === 0) {
      return {
        nom: 'erreur',
        message: 'Le serveur de Kadi ne répond pas. Réessayez dans un instant.',
      };
    }
    return {
      nom: 'erreur',
      message: erreur.error?.detail ?? 'Le prix n’a pas pu être enregistré.',
    };
  }
}
