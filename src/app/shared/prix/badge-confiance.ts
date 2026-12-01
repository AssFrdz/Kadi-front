import { Component, computed, input } from '@angular/core';
import { PrixDeReference } from '../../features/prix/prix-api';
import { NIVEAUX } from './libelles';

/**
 * Le badge qui accompagne chaque prix : « ●●○ Confiance moyenne », dans une pastille de la charte.
 * Réutilisable par les autres écrans (la fiche produit de F3, par exemple) : il suffit de lui passer le prix de référence.
 */
@Component({
  selector: 'app-badge-confiance',
  template: `
    <span [class]="pastille()" [title]="'Score de confiance : ' + score()">
      <span class="points" aria-hidden="true">{{ points() }}</span>
      {{ texte() }}
    </span>
    @if (prix().niveauDeCalcul === 'ENSEIGNE') {
      <small class="repli">Estimé d’après les autres magasins de l’enseigne</small>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      gap: var(--e1);
      justify-items: start;
    }
    .points {
      font-family: var(--police-ticket);
      letter-spacing: 1px;
    }
    .repli {
      color: var(--encre-douce);
      font-size: 0.875rem;
    }
  `,
})
export class BadgeConfiance {
  readonly prix = input.required<PrixDeReference>();

  private readonly niveau = computed(() => NIVEAUX[this.prix().confiance.niveau]);
  protected readonly pastille = computed(() => this.niveau().pastille);
  protected readonly texte = computed(() => this.niveau().texte);
  protected readonly score = computed(() => this.prix().confiance.score.toFixed(2));
  /** 3 points, dont autant de pleins que le niveau : ●●● élevée, ●●○ moyenne, ●○○ faible. */
  protected readonly points = computed(
    () => '●'.repeat(this.niveau().points) + '○'.repeat(3 - this.niveau().points),
  );
}
