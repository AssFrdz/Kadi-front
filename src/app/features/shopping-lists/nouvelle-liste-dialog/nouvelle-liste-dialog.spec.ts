import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CatalogueApi } from '../../catalogue/catalogue-api';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { LISTES_MOCK } from '../shopping-lists-mocks';
import { NouvelleListeDialogComponent } from './nouvelle-liste-dialog';

describe('NouvelleListeDialogComponent', () => {
  const creerListe = vi.fn();
  const ajouter = vi.fn();
  const close = vi.fn();

  beforeEach(() => [creerListe, ajouter, close].forEach((espion) => espion.mockReset()));

  function creer(data: unknown): HTMLElement {
    TestBed.configureTestingModule({
      imports: [NouvelleListeDialogComponent],
      providers: [
        provideIconesTicket(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        { provide: CatalogueApi, useValue: { suggerer: () => of([]) } },
        { provide: TicketsApiService, useValue: { getProduitsFrequents: () => of([{ produitId: 13, nom: 'Lait' }]) } },
        { provide: ShoppingListsApiService, useValue: { creerListe, ajouter } },
      ],
    });
    const fixture = TestBed.createComponent(NouvelleListeDialogComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('button[aria-label="Ajouter Lait"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('ajoute les produits choisis à la liste ouverte, sans demander de nom', () => {
    const liste = structuredClone(LISTES_MOCK[0]);
    ajouter.mockReturnValue(of(liste));
    const element = creer(liste);

    expect(element.textContent).toContain(`Ajouter à « ${liste.nom} »`);
    expect(element.querySelector('input[required]')).toBeNull();
    (element.querySelector('button[type="submit"]') as HTMLButtonElement).click();

    expect(ajouter).toHaveBeenCalledWith(liste.id, [{ produitId: 13, nom: 'Lait', quantite: 1 }]);
    expect(creerListe).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledWith(liste);
  });

  it('sans liste ouverte, crée une nouvelle liste', () => {
    creerListe.mockReturnValue(of({ id: 9 }));
    const element = creer(null);
    const nom = element.querySelector('input[required]') as HTMLInputElement;
    nom.value = 'Barbecue';
    nom.dispatchEvent(new Event('input'));
    (element.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    expect(creerListe).toHaveBeenCalledWith({ nom: 'Barbecue', ticketSourceId: null, lignes: [{ produitId: 13, nom: 'Lait', quantite: 1 }] });
  });
});
