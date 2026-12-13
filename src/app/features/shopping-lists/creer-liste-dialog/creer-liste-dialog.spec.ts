import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { CreerListeDialogComponent } from './creer-liste-dialog';

describe('CreerListeDialogComponent', () => {
  const getProduitsAchetes = vi.fn();
  const creerListe = vi.fn();
  const close = vi.fn();

  beforeEach(() => {
    getProduitsAchetes.mockReset().mockReturnValue(of([
      { produitId: 13, nom: 'Lait', quantite: 2 },
      { produitId: 21, nom: 'Pain', quantite: 1 },
      { produitId: 22, nom: 'Nutella', quantite: 1 },
    ]));
    creerListe.mockReset();
    close.mockReset();
    TestBed.configureTestingModule({
      imports: [CreerListeDialogComponent],
      providers: [
        provideIconesTicket(),
        { provide: MAT_DIALOG_DATA, useValue: { ticketId: 3, enseigne: 'MARCHÉ DES HALLES', acheteLe: '2026-12-12T17:05:00' } },
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        { provide: TicketsApiService, useValue: { getProduitsAchetes } },
        { provide: ShoppingListsApiService, useValue: { creerListe } },
      ],
    });
  });

  it('propose tous les produits cochés et ne garde que ceux laissés cochés', async () => {
    const liste = { id: 9, nom: 'Courses semaine prochaine' };
    creerListe.mockReturnValue(of(liste));
    const fixture = TestBed.createComponent(CreerListeDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    const options = element.querySelectorAll('mat-list-option');
    expect(options.length).toBe(3);
    expect(element.textContent).toContain('3 / 3');

    (options[1] as HTMLElement).click(); // décoche « Pain »
    fixture.detectChanges();
    expect(element.textContent).toContain('2 / 3');

    (element.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    expect(creerListe).toHaveBeenCalledWith({
      nom: 'Courses semaine prochaine',
      ticketSourceId: 3,
      lignes: [{ produitId: 13, nom: 'Lait', quantite: 2 }, { produitId: 22, nom: 'Nutella', quantite: 1 }],
    });
    expect(close).toHaveBeenCalledWith(liste);
  });

  it('empêche de créer une liste sans nom ou sans produit', async () => {
    const fixture = TestBed.createComponent(CreerListeDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const creer = element.querySelector('button[type="submit"]') as HTMLButtonElement;

    const nom = element.querySelector('input[matInput]') as HTMLInputElement;
    nom.value = '   ';
    nom.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(creer.disabled).toBe(true);

    nom.value = 'Barbecue';
    nom.dispatchEvent(new Event('input'));
    (Array.from(element.querySelectorAll('button')).find((b) => b.textContent?.includes('Tout décocher')) as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(creer.disabled).toBe(true);
    expect(creerListe).not.toHaveBeenCalled();
  });
});
