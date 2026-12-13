import { TICKET_A_CORRIGER, TICKET_COHERENT, TICKET_SEMAINE } from './ticket-mocks';
import { produitsFrequents } from './tickets-api';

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
