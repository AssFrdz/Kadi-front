import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { TICKET_SEMAINE } from '../ticket/ticket-mocks';
import { produitsAchetes } from '../ticket/tickets-api';
import { ShoppingListsApiService } from './shopping-lists-api';

describe('produitsAchetes', () => {
  it('ne reprend que les produits reconnus, avec leur nom catalogue et leur quantité', () => {
    const produits = produitsAchetes(TICKET_SEMAINE);
    expect(produits.map((p) => p.nom)).toEqual([
      'Lait demi-écrémé 1 L',
      'Baguette tradition',
      'Coca-Cola Zero Sugar 1,5 L',
      'Pâte à tartiner Nutella 400 g',
      'BN goûters chocolat x 16',
    ]);
    expect(produits[0].quantite).toBe(2);
  });

  it('regroupe un produit acheté sur deux lignes et compte un produit pesé pour une unité', () => {
    const ticket = structuredClone(TICKET_SEMAINE);
    ticket.lignes = [
      { ...ticket.lignes[1] },
      { ...ticket.lignes[1], rang: 7 },
      { ...ticket.lignes[0], quantite: 0.532 },
    ];
    expect(produitsAchetes(ticket)).toEqual([
      { produitId: 21, nom: 'Baguette tradition', quantite: 2 },
      { produitId: 13, nom: 'Lait demi-écrémé 1 L', quantite: 1 },
    ]);
  });
});

describe('ShoppingListsApiService (simulé)', () => {
  let api: ShoppingListsApiService;

  beforeEach(() => {
    vi.useFakeTimers();
    api = TestBed.inject(ShoppingListsApiService);
  });

  afterEach(() => vi.useRealTimers());

  async function attendre<T>(flux: Observable<T>): Promise<T> {
    const resultat = firstValueFrom(flux);
    await vi.advanceTimersByTimeAsync(2000);
    return resultat;
  }

  it('crée une liste depuis un ticket, rien de coché', async () => {
    const liste = await attendre(api.creerListe({
      nom: '  Courses semaine prochaine ',
      ticketSourceId: 3,
      lignes: [{ produitId: 13, nom: 'Lait', quantite: 2 }, { produitId: 21, nom: 'Pain', quantite: 1 }],
    }));
    expect(liste.nom).toBe('Courses semaine prochaine');
    expect(liste.archivee).toBe(false);
    expect(liste.lignes.every((l) => !l.coche)).toBe(true);
    expect((await attendre(api.getListe(liste.id))).ticketSourceId).toBe(3);
  });

  it('refuse une liste sans nom ou sans produit', async () => {
    const sansNom = firstValueFrom(api.creerListe({ nom: ' ', ticketSourceId: null, lignes: [{ produitId: 1, nom: 'x', quantite: 1 }] }))
      .catch((e: unknown) => e);
    const sansProduit = firstValueFrom(api.creerListe({ nom: 'Vide', ticketSourceId: null, lignes: [] })).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await sansNom).toMatchObject({ status: 400 });
    expect(await sansProduit).toMatchObject({ status: 400 });
  });

  it('coche, archive puis supprime une liste', async () => {
    const cochee = await attendre(api.cocher(1, 'produit-11', true));
    expect(cochee.lignes.find((l) => l.produitId === 11)?.coche).toBe(true);

    const archivee = await attendre(api.archiver(1));
    expect(archivee.archivee).toBe(true);
    const refus = firstValueFrom(api.cocher(1, 'produit-22', true)).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await refus).toMatchObject({ status: 409 });

    await attendre(api.supprimer(1));
    expect((await attendre(api.getListes())).some((l) => l.id === 1)).toBe(false);
  });
});
