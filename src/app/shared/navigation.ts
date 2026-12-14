import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { UtilisateurCourantService } from '../core/utilisateur/utilisateur-courant.service';

interface EntreeMenu {
  libelle: string;
  lien: string;
  /** L'accueil n'est actif que sur « / » exactement. */
  exact: boolean;
}

const MENU: readonly EntreeMenu[] = [
  { libelle: 'Accueil', lien: '/', exact: true },
  { libelle: 'Mes listes', lien: '/shopping-lists', exact: false },
  { libelle: 'Historique des achats', lien: '/historique', exact: false },
  { libelle: 'Catalogue', lien: '/catalogue', exact: false },
  { libelle: 'Prix', lien: '/prix', exact: false },
  { libelle: 'Où acheter', lien: '/ou-acheter', exact: false },
];

const ADMINISTRATION: readonly EntreeMenu[] = [
  { libelle: 'Modération', lien: '/moderation', exact: false },
  { libelle: 'Administration', lien: '/admin/rapprochements', exact: false },
];

/** Pages réservées aux administrateurs : un autre profil n'y reste pas. */
const PAGES_ADMIN = ['/admin', '/moderation'];

/**
 * En-tête commun à toute l'application : menu organisé par usage, et choix de l'utilisateur simulé
 * (Kadi n'a pas de connexion). L'import de ticket n'y figure pas : c'est une action de l'historique.
 */
@Component({
  selector: 'kadi-navigation',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="entete">
      <div class="conteneur entete-interieur">
        <a routerLink="/" aria-label="Kadi, accueil" class="marque">
          <img class="logo" src="logo-kadi.png" width="770" height="560" alt="Kadi" />
        </a>

        <button type="button" class="bouton-menu" [attr.aria-expanded]="ouvert()" aria-controls="menu-principal"
          (click)="ouvert.set(!ouvert())">
          Menu <span aria-hidden="true">{{ ouvert() ? '−' : '+' }}</span>
        </button>

        <nav id="menu-principal" class="menu" [class.menu--ouvert]="ouvert()" aria-label="Principal">
          @for (entree of entrees(); track entree.lien) {
            <a [routerLink]="entree.lien" routerLinkActive="actif" ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="{ exact: entree.exact }">{{ entree.libelle }}</a>
          }
        </nav>

        <label class="utilisateur">
          <span class="utilisateur__libelle">Utilisateur actuel</span>
          <select [value]="courantId() ?? ''" (change)="choisir($any($event.target).value)">
            @if (courantId() === null) {
              <option value="">Choisir un profil…</option>
            }
            @for (u of utilisateurs.utilisateurs(); track u.id) {
              <option [value]="u.id" [selected]="u.id === courantId()">{{ u.nomAffiche }}</option>
            }
          </select>
        </label>
      </div>
    </header>
  `,
  styles: `
    .entete { background: var(--blanc); border-bottom: 1px solid var(--trait-doux); }
    .entete-interieur {
      display: flex; flex-wrap: wrap; align-items: center; gap: var(--e3) var(--e5);
      min-height: 80px; padding-block: var(--e3);
    }
    .logo { display: block; height: 52px; width: auto; }
    .menu { display: flex; flex-wrap: wrap; gap: var(--e1); }
    .menu a {
      padding: var(--e2) var(--e4); border: var(--epaisseur) solid transparent; border-radius: var(--rayon-pilule);
      font-size: 0.875rem; font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    .menu a:hover { border-color: var(--trait-doux); }
    .menu a.actif { border-color: var(--trait); background: var(--menthe-claire); }
    .utilisateur { display: grid; gap: 2px; margin-left: auto; font-size: 0.75rem; color: var(--encre-douce); }
    .utilisateur select {
      padding: var(--e1) var(--e2); border: var(--epaisseur) solid var(--trait-doux); border-radius: var(--rayon-s);
      background: var(--surface); color: var(--encre); font: 600 0.875rem var(--police-texte);
    }
    .bouton-menu {
      display: none; margin-left: auto; padding: var(--e2) var(--e4); border: var(--epaisseur) solid var(--trait);
      border-radius: var(--rayon-pilule); background: var(--surface); font: 600 0.875rem var(--police-texte);
    }
    @media (max-width: 900px) {
      .logo { height: 40px; }
      .bouton-menu { display: inline-flex; gap: var(--e2); }
      .menu { display: none; order: 3; width: 100%; flex-direction: column; }
      .menu--ouvert { display: flex; }
      .utilisateur { order: 4; width: 100%; margin-left: 0; }
    }
  `,
})
export class Navigation {
  protected readonly utilisateurs = inject(UtilisateurCourantService);
  private readonly router = inject(Router);
  protected readonly ouvert = signal(false);
  protected readonly courantId = computed(() => this.utilisateurs.courant()?.id ?? null);
  protected readonly entrees = computed(() =>
    this.utilisateurs.estAdmin() ? [...MENU, ...ADMINISTRATION] : MENU,
  );

  constructor() {
    this.utilisateurs.charger();
    // Referme le menu mobile après chaque navigation.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.ouvert.set(false));
  }

  protected choisir(valeur: string): void {
    this.utilisateurs.choisir(valeur ? Number(valeur) : null);
    // Un profil non administrateur ne reste pas sur une page d'administration.
    if (!this.utilisateurs.estAdmin() && PAGES_ADMIN.some((page) => this.router.url.startsWith(page))) {
      void this.router.navigateByUrl('/');
    }
  }
}
