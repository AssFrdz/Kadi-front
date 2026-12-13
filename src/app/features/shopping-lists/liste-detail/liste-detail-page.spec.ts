import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { provideIconesTicket } from '../../ticket/partage/icones';
import { ShoppingListsApiService } from '../shopping-lists-api';
import { LISTES_MOCK } from '../shopping-lists-mocks';
import { ListeDetailPageComponent } from './liste-detail-page';

describe('ListeDetailPageComponent', () => {
  const getListe = vi.fn();
  const cocher = vi.fn();
  const supprimer = vi.fn();
  const open = vi.fn();

  beforeEach(() => {
    getListe.mockReset().mockReturnValue(of(structuredClone(LISTES_MOCK[0])));
    cocher.mockReset();
    supprimer.mockReset();
    open.mockReset();
    TestBed.configureTestingModule({
      imports: [ListeDetailPageComponent],
      providers: [
        provideRouter([]),
        provideIconesTicket(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '1' })) } },
        { provide: ShoppingListsApiService, useValue: { getListe, cocher, supprimer, archiver: vi.fn() } },
        { provide: MatDialog, useValue: { open } },
      ],
    });
  });

  function cases(element: HTMLElement): HTMLInputElement[] {
    return Array.from(element.querySelectorAll('mat-checkbox input'));
  }

  it('affiche la progression et la met à jour quand on coche', () => {
    cocher.mockReturnValue(of(LISTES_MOCK[0]));
    const fixture = TestBed.createComponent(ListeDetailPageComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.progression')?.textContent).toContain('2 / 5');

    cases(element)[1].click(); // Coca-Cola Zero
    fixture.detectChanges();
    expect(cocher).toHaveBeenCalledWith(1, 'produit-11', true);
    expect(element.querySelector('.progression')?.textContent).toContain('3 / 5');
  });

  it('remet la case dans son état si l’enregistrement échoue', () => {
    cocher.mockReturnValue(throwError(() => new Error('réseau')));
    const fixture = TestBed.createComponent(ListeDetailPageComponent);
    fixture.detectChanges();
    cases(fixture.nativeElement)[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.progression')?.textContent).toContain('2 / 5');
  });

  it('demande confirmation avant de supprimer, puis revient aux listes', () => {
    open.mockReturnValue({ afterClosed: () => of(true) });
    supprimer.mockReturnValue(of(undefined));
    const fixture = TestBed.createComponent(ListeDetailPageComponent);
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('button.supprimer') as HTMLButtonElement).click();
    expect(open.mock.calls[0][1].data.titre).toBe('Supprimer définitivement cette liste ?');
    expect(supprimer).toHaveBeenCalledWith(1);
    expect(naviguer).toHaveBeenCalledWith(['/shopping-lists']);
  });

  it('ne supprime rien si l’utilisateur annule', () => {
    open.mockReturnValue({ afterClosed: () => of(false) });
    const fixture = TestBed.createComponent(ListeDetailPageComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('button.supprimer') as HTMLButtonElement).click();
    expect(supprimer).not.toHaveBeenCalled();
  });
});
