import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { UtilisateurCourantService } from '../../core/utilisateur/utilisateur-courant.service';
import { PrixRecentsApiService } from '../prix/prix-recents-api';
import { ShoppingListsApiService } from '../shopping-lists/shopping-lists-api';
import { LISTES_MOCK } from '../shopping-lists/shopping-lists-mocks';
import { provideIconesTicket } from '../ticket/partage/icones';
import { TicketsApiService } from '../ticket/tickets-api';
import { Accueil } from './accueil';

describe('Accueil', () => {
  const getHistorique = vi.fn();

  beforeEach(() => {
    getHistorique.mockReset().mockReturnValue(of([
      { id: 3, enseigne: 'MARCHÉ DES HALLES', acheteLe: '2026-12-12T17:05:00', total: 12.4, nombreArticles: 6, nombreProduitsReconnus: 5 },
    ]));
    TestBed.configureTestingModule({
      imports: [Accueil],
      providers: [
        provideRouter([]),
        provideIconesTicket(),
        { provide: UtilisateurCourantService, useValue: { prenom: signal('Karim') } },
        { provide: ShoppingListsApiService, useValue: { getListes: () => of(structuredClone([...LISTES_MOCK])) } },
        {
          provide: TicketsApiService,
          useValue: { getHistorique, getProduitsFrequents: () => of([{ produitId: 13, nom: 'Lait demi-écrémé 1 L', nombreAchats: 2, dernierAchat: null }]) },
        },
        { provide: PrixRecentsApiService, useValue: { getPrixRecents: () => of([]) } },
      ],
    });
  });

  it('salue l’utilisateur et propose les deux actions rapides', async () => {
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent).toContain('Bonjour Karim');
    const actions = page.querySelector('[aria-label="Actions rapides"]')?.textContent ?? '';
    expect(actions).toContain('Nouvelle liste');
    expect(actions).toContain('Importer un ticket');
    expect(page.querySelector('a[href="/historique/import"]')).not.toBeNull();
  });

  it('ne parle plus de connexion', async () => {
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    const texte = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texte).not.toMatch(/connect|créer un compte|invité/i);
  });

  it('rassemble listes actives, derniers achats, produits fréquents et prix', async () => {
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    const titres = Array.from(page.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['Listes actives', 'Derniers achats', 'Produits les plus achetés', 'Prix récemment mis à jour']);
    // Seules les listes non archivées, trois au plus.
    const listes = page.querySelectorAll('section[aria-labelledby="titre-listes"] li');
    expect(listes.length).toBe(Math.min(3, LISTES_MOCK.filter((l) => !l.archivee).length));
    expect(page.querySelector('a[href="/historique/3"]')?.textContent).toContain('MARCHÉ DES HALLES');
    expect(page.textContent).toContain('Lait demi-écrémé 1 L');
  });

  it('isole l’erreur d’une section sans bloquer les autres', async () => {
    getHistorique.mockReturnValue(throwError(() => new Error('panne')));
    const fixture = TestBed.createComponent(Accueil);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('section[aria-labelledby="titre-achats"] [role="alert"]')).not.toBeNull();
    expect(page.querySelectorAll('section[aria-labelledby="titre-listes"] li').length).toBeGreaterThan(0);
  });
});
