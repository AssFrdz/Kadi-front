import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideIconesTicket } from '../partage/icones';
import { TicketApiService } from '../ticket-api';
import { TICKET_A_CORRIGER } from '../ticket-mocks';
import { TicketImportPageComponent } from './ticket-import-page';

describe('TicketImportPageComponent', () => {
  const uploadTicket = vi.fn();

  beforeEach(() => {
    uploadTicket.mockReset();
    TestBed.configureTestingModule({
      imports: [TicketImportPageComponent],
      providers: [provideRouter([]), provideIconesTicket(), { provide: TicketApiService, useValue: { uploadTicket } }],
    });
  });

  function deposer(element: HTMLElement, fichier: File): void {
    const evenement = new Event('drop', { cancelable: true }) as DragEvent;
    Object.defineProperty(evenement, 'dataTransfer', { value: { files: [fichier] } });
    element.querySelector('.depot')!.dispatchEvent(evenement);
  }

  function boutonImporter(element: HTMLElement): HTMLButtonElement {
    return element.querySelector('.bouton-importer') as HTMLButtonElement;
  }

  it('laisse les deux consentements décochés et l’import désactivé sans fichier', () => {
    const fixture = TestBed.createComponent(TicketImportPageComponent);
    fixture.detectChanges();
    const cases = fixture.nativeElement.querySelectorAll('mat-checkbox input') as NodeListOf<HTMLInputElement>;
    expect(cases.length).toBe(2);
    cases.forEach((caseACocher) => expect(caseACocher.checked).toBe(false));
    expect(boutonImporter(fixture.nativeElement).disabled).toBe(true);
  });

  it('signale un fichier vide et un format non supporté', () => {
    const fixture = TestBed.createComponent(TicketImportPageComponent);
    fixture.detectChanges();
    deposer(fixture.nativeElement, new File([], 'vide.txt', { type: 'text/plain' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ce fichier est vide');
    deposer(fixture.nativeElement, new File(['%PDF'], 'ticket.pdf', { type: 'application/pdf' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Format non supporté');
    expect(boutonImporter(fixture.nativeElement).disabled).toBe(true);
  });

  it('importe avec les consentements choisis puis ouvre le résultat', () => {
    uploadTicket.mockReturnValue(of({ ...TICKET_A_CORRIGER, id: 7 }));
    const fixture = TestBed.createComponent(TicketImportPageComponent);
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    const fichier = new File(['COCA ZERO 15L 1,99'], 'ticket.txt', { type: 'text/plain' });
    deposer(fixture.nativeElement, fichier);
    (fixture.nativeElement.querySelector('mat-checkbox input') as HTMLInputElement).click();
    fixture.detectChanges();
    boutonImporter(fixture.nativeElement).click();
    expect(uploadTicket).toHaveBeenCalledWith({ fichier, reutiliserPrix: true, reutiliserCatalogue: false });
    expect(naviguer).toHaveBeenCalledWith(['/historique', 7]);
  });
});
