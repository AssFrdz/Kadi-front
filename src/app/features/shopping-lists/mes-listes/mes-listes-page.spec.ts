import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { UtilisateurCourantService } from '../../../core/utilisateur/utilisateur-courant.service';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { LISTES_MOCK } from '../shopping-lists-mocks';
import { ListeCourses } from '../shopping-list.model';
import { MesListesPageComponent } from './mes-listes-page';

describe('MesListesPageComponent', () => {
  const principale: ListeCourses = {
    id: 50, nom: 'Ma liste', principale: true, archivee: false, dateCreation: '2026-12-01T10:00:00Z', ticketSourceId: null,
    lignes: [
      { id: 'a', produitId: 13, besoinPersonnelId: null, nom: 'Lait', quantite: 1, coche: false },
      { id: 'b', produitId: null, besoinPersonnelId: 51, nom: 'BN CHOC X2', quantite: 1, coche: false },
      { id: 'c', produitId: null, besoinPersonnelId: 52, nom: 'EAU MINERALE', quantite: 1, coche: false },
    ],
  };

  function creer(getListes: () => Observable<ListeCourses[]>): HTMLElement {
    TestBed.configureTestingModule({
      imports: [MesListesPageComponent],
      providers: [
        provideRouter([]),
        provideIconesTicket(),
        { provide: ShoppingListsApiService, useValue: { getListes } },
        { provide: UtilisateurCourantService, useValue: { id: signal(1) } },
      ],
    });
    const fixture = TestBed.createComponent(MesListesPageComponent);
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche la liste principale, sans archivage ni suppression, et ouvre /liste', () => {
    const element = creer(() => of([principale, structuredClone(LISTES_MOCK[0])]));

    expect(element.querySelector('a[href="/liste"]')).not.toBeNull();
    expect(element.textContent).toContain('3 produits');
    expect(element.textContent).toContain('dont 2 personnalisés');
    expect(element.querySelector('button[aria-label="Archiver Ma liste"]')).toBeNull();
    expect(element.querySelector('button[aria-label="Supprimer Ma liste"]')).toBeNull();
    expect(element.querySelector(`button[aria-label="Archiver ${LISTES_MOCK[0].nom}"]`)).not.toBeNull();
  });

  it('propose de réessayer si les listes ne se chargent pas', () => {
    const element = creer(() => throwError(() => new Error('API éteinte')));

    expect(element.textContent).toContain('Je n’ai pas pu charger tes listes');
  });
});
