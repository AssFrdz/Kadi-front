import { TICKET_A_CORRIGER, TICKET_COHERENT, TICKET_SEMAINE } from './ticket-mocks';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { TicketDetailDto, TicketResumeDto } from './ticket-dto';
import { TicketsApiService, produitsFrequents } from './tickets-api';

describe('produitsFrequents', () => {
  it('classe les produits par nombre de tickets où ils apparaissent', () => {
    const frequents = produitsFrequents([TICKET_A_CORRIGER, TICKET_COHERENT, TICKET_SEMAINE]);

    const nombres = frequents.map((p) => p.nombreAchats);
    expect(nombres).toEqual([...nombres].sort((a, b) => b - a));
    // Le lait (13) et le Coca (11) figurent sur le ticket à corriger et sur celui de la semaine.
    expect(frequents.slice(0, 2).map((p) => p.produitId).sort()).toEqual([11, 13]);
    expect(frequents[0].nombreAchats).toBe(2);
  });

  it('retient la date du dernier achat', () => {
    const lait = produitsFrequents([TICKET_A_CORRIGER, TICKET_SEMAINE]).find((p) => p.produitId === 13);

    expect(lait?.dernierAchat).toBe(TICKET_SEMAINE.acheteLe);
  });

  it('ignore les lignes sans produit du catalogue', () => {
    expect(produitsFrequents([TICKET_COHERENT]).every((p) => p.produitId !== null)).toBe(true);
  });
});

describe('TicketsApiService', () => {
  const resume: TicketResumeDto = {
    id: 5, magasinId: 7, magasinNom: 'Super Kadi Demo', acheteLe: '2026-12-12T17:05:00', total: 4.9,
    nombreLignes: 2, aValider: 1, reutiliserPrix: false, reutiliserCatalogue: false, importeLe: '2026-12-13T10:00:00Z',
  };
  const detail: TicketDetailDto = {
    ticket: resume,
    lignes: [
      { rang: 1, libelle: 'NUTELLA 750G', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '4,90', montant: 4.9,
        produitId: 22, produitLibelle: 'Nutella 750 g', score: 0.95, etat: 'RAPPROCHEE_AUTO' },
      { rang: 2, libelle: 'SAC', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '0,00', montant: 0,
        produitId: null, produitLibelle: null, score: 0.1, etat: 'INCONNUE' },
    ],
  };

  it('construit l’historique à partir de GET /tickets et du détail de chaque ticket', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const historique = firstValueFrom(TestBed.inject(TicketsApiService).getHistorique());

    http.expectOne('/api/v1/tickets').flush([resume]);
    http.expectOne('/api/v1/tickets/5').flush(detail);

    expect(await historique).toEqual([{
      id: 5, enseigne: 'Super Kadi Demo', acheteLe: '2026-12-12T17:05:00', total: 4.9,
      nombreArticles: 2, nombreProduitsReconnus: 1,
    }]);
    http.verify();
  });
});
