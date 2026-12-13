import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EurosPipe } from '../ticket/partage/format';
import { variation } from './prix-recents-api';
import { PrixRecent } from './prix.model';

/** « ▼ 0,04 € », « ▲ 0,20 € », « stable » ou « nouveau » : l'évolution d'un prix depuis sa valeur précédente. */
@Component({
  selector: 'kadi-variation-prix',
  imports: [EurosPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let ecart = ecartPrix();
    @if (ecart === null) {
      <span class="variation variation--nouveau">nouveau</span>
    } @else if (ecart === 0) {
      <span class="variation">stable</span>
    } @else if (ecart < 0) {
      <span class="variation variation--baisse"><span aria-hidden="true">▼</span> baisse de {{ -ecart | euros }}</span>
    } @else {
      <span class="variation variation--hausse"><span aria-hidden="true">▲</span> hausse de {{ ecart | euros }}</span>
    }
  `,
  styles: `
    .variation { color: var(--encre-douce); font-size: 0.8125rem; font-weight: 600; white-space: nowrap; }
    .variation--baisse { color: var(--panier); }
    .variation--hausse { color: var(--erreur); }
    .variation--nouveau { color: var(--alerte); }
  `,
})
export class VariationPrix {
  readonly prix = input.required<PrixRecent>();
  protected readonly ecartPrix = computed(() => variation(this.prix()));
}
