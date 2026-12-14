import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EtatRapprochement, LIBELLES_ETAT } from '../ticket.model';

const ICONE_ETAT: Record<EtatRapprochement, string> = {
  RAPPROCHEE_AUTO: 'coherent',
  VALIDEE: 'coherent',
  A_VALIDER: 'attention',
  INCONNUE: 'inconnu',
};

/** Pastille colorée d'un état de rapprochement : vert, orange ou rouge, toujours doublée d'un texte et d'une icône. */
@Component({
  selector: 'kadi-etat-badge',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [attr.data-etat]="etat()"><mat-icon [svgIcon]="icone()" aria-hidden="true" />{{ libelle() }}</span>`,
  styles: `
    .badge {
      display: inline-flex; align-items: center; gap: var(--e1);
      padding: 2px var(--e3) 2px var(--e2);
      border: var(--epaisseur) solid currentColor; border-radius: var(--rayon-pilule);
      font: 600 0.8125rem/1.5 var(--police-texte); white-space: nowrap;
    }
    mat-icon { width: 16px; height: 16px; }
    [data-etat='RAPPROCHEE_AUTO'], [data-etat='VALIDEE'] { background: var(--menthe-claire); color: var(--panier); }
    [data-etat='A_VALIDER'] { background: var(--alerte-fond); color: var(--alerte); }
    [data-etat='INCONNUE'] { background: var(--tomate-claire); color: var(--erreur); }
  `,
})
export class EtatBadge {
  readonly etat = input.required<EtatRapprochement>();
  protected readonly libelle = computed(() => LIBELLES_ETAT[this.etat()]);
  protected readonly icone = computed(() => ICONE_ETAT[this.etat()]);
}
