import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { TicketsApiService } from '../../ticket/tickets-api';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { CreerListeDialogComponent } from './creer-liste-dialog';

describe('CreerListeDialogComponent', () => {
  const getContenuTicket = vi.fn();
  const conserverArticles = vi.fn();
  const creerListe = vi.fn();
  const ajouter = vi.fn();
  const getListes = vi.fn();
  const close = vi.fn();

  beforeEach(() => {
    getContenuTicket.mockReset().mockReturnValue(of({
      produits: [
        { produitId: 13, nom: 'Lait', quantite: 2 },
        { produitId: 21, nom: 'Pain', quantite: 1 },
        { produitId: 22, nom: 'Nutella', quantite: 1 },
      ],
      inconnus: [],
    }));
    conserverArticles.mockReset();
    creerListe.mockReset();
    ajouter.mockReset();
    getListes.mockReset().mockReturnValue(of([
      { id: 50, nom: 'Ma liste', principale: true, archivee: false, lignes: [] },
      { id: 60, nom: 'Vieille liste', principale: false, archivee: true, lignes: [] },
    ]));
    close.mockReset();
    TestBed.configureTestingModule({
      imports: [CreerListeDialogComponent],
      providers: [
        provideIconesTicket(),
        { provide: MAT_DIALOG_DATA, useValue: { ticketId: 3, enseigne: 'MARCHÉ DES HALLES', acheteLe: '2026-12-12T17:05:00' } },
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        { provide: TicketsApiService, useValue: { getContenuTicket, conserverArticles } },
        { provide: ShoppingListsApiService, useValue: { creerListe, ajouter, getListes } },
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

  it('propose les articles inconnus et garde ceux laissés cochés comme produits personnalisés', async () => {
    getContenuTicket.mockReturnValue(of({
      produits: [{ produitId: 13, nom: 'Lait', quantite: 1 }],
      inconnus: [{ rang: 2, libelle: 'BN CHOC X2' }, { rang: 4, libelle: 'EAU MINERALE' }],
    }));
    conserverArticles.mockReturnValue(of([{ rang: 2, besoinId: 51, libelle: 'BN CHOC X2' }]));
    creerListe.mockReturnValue(of({ id: 9 }));
    const fixture = TestBed.createComponent(CreerListeDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Articles non reconnus');
    expect(element.textContent).toContain('2 / 2');
    (element.querySelectorAll('mat-list-option')[2] as HTMLElement).click(); // décoche « EAU MINERALE »
    fixture.detectChanges();

    (element.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    expect(conserverArticles).toHaveBeenCalledWith(3, [2]);
    expect(creerListe).toHaveBeenCalledWith({
      nom: 'Courses semaine prochaine',
      ticketSourceId: 3,
      lignes: [
        { produitId: 13, nom: 'Lait', quantite: 1 },
        { produitId: null, besoinPersonnelId: 51, nom: 'BN CHOC X2', quantite: 1 },
      ],
    });
  });

  it('crée une liste depuis un ticket dont aucun article n’est reconnu', async () => {
    getContenuTicket.mockReturnValue(of({ produits: [], inconnus: [{ rang: 1, libelle: 'NUTELLA 750G' }] }));
    conserverArticles.mockReturnValue(of([{ rang: 1, besoinId: 7, libelle: 'NUTELLA 750G' }]));
    creerListe.mockReturnValue(of({ id: 9 }));
    const fixture = TestBed.createComponent(CreerListeDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const creer = (fixture.nativeElement as HTMLElement).querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(creer.disabled).toBe(false);
    creer.click();
    expect(creerListe).toHaveBeenCalledWith(expect.objectContaining({
      lignes: [{ produitId: null, besoinPersonnelId: 7, nom: 'NUTELLA 750G', quantite: 1 }],
    }));
  });

  it('ajoute les articles à une liste existante choisie dans la liste déroulante', async () => {
    const maListe = { id: 50, nom: 'Ma liste' };
    ajouter.mockReturnValue(of(maListe));
    const fixture = TestBed.createComponent(CreerListeDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    (element.querySelector('mat-select') as HTMLElement).click();
    fixture.detectChanges();
    const options = Array.from(document.querySelectorAll('mat-option')).map((o) => o.textContent ?? '');
    expect(options.some((o) => o.includes('Ma liste'))).toBe(true);
    expect(options.some((o) => o.includes('Vieille liste'))).toBe(false); // archivée
    (Array.from(document.querySelectorAll('mat-option')).find((o) => o.textContent?.includes('Ma liste')) as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('input[matInput]')).toBeNull();
    const bouton = element.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(bouton.textContent).toContain('Ajouter');
    bouton.click();
    expect(creerListe).not.toHaveBeenCalled();
    expect(ajouter).toHaveBeenCalledWith(50, [
      { produitId: 13, nom: 'Lait', quantite: 2 },
      { produitId: 21, nom: 'Pain', quantite: 1 },
      { produitId: 22, nom: 'Nutella', quantite: 1 },
    ]);
    expect(close).toHaveBeenCalledWith(maListe);
  });
});
