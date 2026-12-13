import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { provideIconesTicket } from '../partage/icones';
import { TicketApiService } from '../ticket-api';
import { TICKET_A_CORRIGER } from '../ticket-mocks';
import { Ticket } from '../ticket.model';
import { TicketDetailPageComponent } from './ticket-detail-page';

describe('TicketDetailPageComponent', () => {
  const getTicket = vi.fn();
  const corrigerLigne = vi.fn();

  beforeEach(() => {
    getTicket.mockReset().mockReturnValue(of(structuredClone(TICKET_A_CORRIGER)));
    corrigerLigne.mockReset();
    TestBed.configureTestingModule({
      imports: [TicketDetailPageComponent],
      providers: [
        provideRouter([]),
        provideIconesTicket(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '1' })) } },
        { provide: TicketApiService, useValue: { getTicket, corrigerLigne } },
      ],
    });
  });

  function afficher(): HTMLElement {
    const fixture = TestBed.createComponent(TicketDetailPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche le résumé, les articles, la correction et les lignes non reconnues', () => {
    const page = afficher();
    expect(getTicket).toHaveBeenCalledWith(1);
    expect(page.textContent).toContain('Correction nécessaire');
    expect(page.querySelectorAll('tr.mat-mdc-row').length).toBe(6);
    expect(page.querySelector('kadi-correction-ocr-card')?.textContent).toContain('185');
    expect(page.textContent).toContain('Lignes non reconnues');
  });

  it('accepter la correction appelle l’API et passe le ticket en cohérent', () => {
    const corrige: Ticket = { ...structuredClone(TICKET_A_CORRIGER), coherent: true, correction: null, totalCalcule: 9.59 };
    corrigerLigne.mockReturnValue(of(corrige));
    const fixture = TestBed.createComponent(TicketDetailPageComponent);
    fixture.detectChanges();
    const accepter = Array.from(fixture.nativeElement.querySelectorAll('kadi-correction-ocr-card button') as NodeListOf<HTMLButtonElement>)
      .find((bouton) => bouton.textContent?.includes('Accepter'))!;
    accepter.click();
    fixture.detectChanges();
    expect(corrigerLigne).toHaveBeenCalledWith(1, 3, 1.85);
    expect(fixture.nativeElement.textContent).toContain('Ticket cohérent');
    expect(fixture.nativeElement.querySelector('kadi-correction-ocr-card')).toBeNull();
  });

  it('refuser la correction masque la carte sans appeler l’API', () => {
    const fixture = TestBed.createComponent(TicketDetailPageComponent);
    fixture.detectChanges();
    const refuser = Array.from(fixture.nativeElement.querySelectorAll('kadi-correction-ocr-card button') as NodeListOf<HTMLButtonElement>)
      .find((bouton) => bouton.textContent?.includes('Refuser'))!;
    refuser.click();
    fixture.detectChanges();
    expect(corrigerLigne).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('kadi-correction-ocr-card')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Correction nécessaire');
  });
});
