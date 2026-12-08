import { Component, input } from '@angular/core';
import { PrixDeReference } from '../../features/prix/prix-api';
import { ilYA, MOTIFS, PREUVES, prixEnEuros } from './libelles';

/**
 * Le détail d'un prix de référence : les relevés retenus, puis les écartés avec leur motif.
 * C'est la « raison d'y croire » promise par F2. Les lignes sont en police « ticket » (charte : DM Mono).
 */
@Component({
  selector: 'app-detail-releves',
  template: `
    <details>
      <summary>
        {{ prix().retenus.length }} relevé(s) retenu(s)
        @if (prix().ecartes.length > 0) {
          · {{ prix().ecartes.length }} écarté(s)
        }
      </summary>

      <h3>Retenus</h3>
      <ul>
        @for (releve of prix().retenus; track releve.id) {
          <li>
            <strong>{{ euros(releve.prix) }}</strong> · {{ depuis(releve.releveLe) }} ·
            {{ preuves[releve.preuve] }}
          </li>
        }
      </ul>

      @if (prix().ecartes.length > 0) {
        <h3>Écartés</h3>
        <ul class="ecartes">
          @for (ecarte of prix().ecartes; track ecarte.releve.id) {
            <li>
              <s>{{ euros(ecarte.releve.prix) }}</s> · {{ depuis(ecarte.releve.releveLe) }} ·
              {{ preuves[ecarte.releve.preuve] }} — {{ motifs[ecarte.motif] }}
            </li>
          }
        </ul>
      }
    </details>
  `,
  styles: `
    :host {
      display: block;
    }
    summary {
      min-height: 44px;
      display: flex;
      align-items: center;
      color: var(--encre);
      font-weight: 600;
      cursor: pointer;
    }
    h3 {
      margin: var(--e3) 0 var(--e2);
      font-size: 1rem;
    }
    ul {
      display: grid;
      gap: var(--e1);
      margin: 0;
      padding-left: var(--e5);
      font: 0.875rem/1.5 var(--police-ticket);
    }
    .ecartes {
      color: var(--encre-douce);
    }
  `,
})
export class DetailReleves {
  readonly prix = input.required<PrixDeReference>();

  protected readonly preuves = PREUVES;
  protected readonly motifs = MOTIFS;
  protected readonly euros = (valeur: number) => prixEnEuros(valeur);
  protected readonly depuis = (dateIso: string) => ilYA(dateIso);
}
