import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { UtilisateurCourantService } from '../../../core/utilisateur/utilisateur-courant.service';
import { ListeApi } from '../../liste/liste-api';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { MesListesPageComponent } from './mes-listes-page';

describe('MesListesPageComponent', () => {
  function creer(consulter: () => unknown): HTMLElement {
    TestBed.configureTestingModule({
      imports: [MesListesPageComponent],
      providers: [
        provideRouter([]),
        provideIconesTicket(),
        { provide: ShoppingListsApiService, useValue: { getListes: () => of([]) } },
        { provide: ListeApi, useValue: { consulter } },
        { provide: UtilisateurCourantService, useValue: { id: signal(1) } },
      ],
    });
    const fixture = TestBed.createComponent(MesListesPageComponent);
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche la liste enregistrée de F1 en tête des listes actives', () => {
    const element = creer(() => of({
      lignes: [{ type: 'PRODUIT' }, { type: 'BESOIN_PERSONNALISE' }, { type: 'BESOIN_PERSONNALISE' }],
    }));

    expect(element.querySelector('a[href="/liste"]')).not.toBeNull();
    expect(element.textContent).toContain('3 articles');
    expect(element.textContent).toContain('dont 2 personnalisés');
    expect(element.textContent).not.toContain('Aucune liste en cours');
  });

  it('reste utilisable si la liste F1 ne se charge pas', () => {
    const element = creer(() => throwError(() => new Error('API éteinte')));

    expect(element.querySelector('a[href="/liste"]')).toBeNull();
    expect(element.textContent).toContain('Aucune liste en cours');
  });
});
