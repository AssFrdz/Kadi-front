import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UtilisateurCourantService, UtilisateurSimule } from '../core/utilisateur/utilisateur-courant.service';
import { Navigation } from './navigation';

const PROFILS: UtilisateurSimule[] = [
  { id: 1, nomAffiche: 'Karim (consommateur)', role: 'UTILISATEUR' },
  { id: 3, nomAffiche: 'Admin Kadi', role: 'ADMINISTRATEUR' },
];

describe('Navigation', () => {
  function creer(estAdmin: boolean): HTMLElement {
    TestBed.configureTestingModule({
      imports: [Navigation],
      providers: [
        provideRouter([]),
        {
          provide: UtilisateurCourantService,
          useValue: {
            utilisateurs: signal(PROFILS),
            courant: signal(PROFILS[estAdmin ? 1 : 0]),
            estAdmin: signal(estAdmin),
            choisir: () => undefined,
            charger: () => undefined,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Navigation);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function entrees(element: HTMLElement): string[] {
    return Array.from(element.querySelectorAll('nav a')).map((a) => a.textContent?.trim() ?? '');
  }

  it('organise le menu par usage, sans import de ticket ni connexion', () => {
    const element = creer(false);

    expect(entrees(element)).toEqual(['Accueil', 'Mes listes', 'Historique des achats', 'Catalogue', 'Prix', 'Où acheter']);
    expect(element.textContent).not.toMatch(/importer|connect|créer un compte/i);
  });

  it('ajoute Modération et Administration pour un administrateur', () => {
    expect(entrees(creer(true)).slice(-2)).toEqual(['Modération', 'Administration']);
  });
});
