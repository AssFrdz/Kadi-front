import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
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

describe('ShoppingListsApiService', () => {
  let api: ShoppingListsApiService;
  let http: HttpTestingController;

  const ligneDto = (id: string, type: string, referenceId: number, libelle: string, quantite = 1, coche = false) =>
    ({ id, type, referenceId, libelle, marque: null, formatProduit: null, quantite, unite: 'ARTICLE', coche });
  const listeDto = (id: number, lignes: unknown[] = [], principale = false) => ({
    id, nom: principale ? 'Ma liste' : 'Barbecue', principale, archivee: false,
    dateCreation: '2026-12-13T10:00:00Z', ticketSourceId: null, lignes,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ShoppingListsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lit les listes du back et distingue produits et besoins personnalisés', async () => {
    const listes = firstValueFrom(api.getListes());
    http.expectOne('/api/v1/listes').flush([listeDto(1, [
      ligneDto('a', 'PRODUIT', 13, 'Lait', 2, true),
      ligneDto('b', 'BESOIN_PERSONNALISE', 51, 'BN CHOC X2'),
    ], true)]);

    const [principale] = await listes;
    expect(principale.principale).toBe(true);
    expect(principale.lignes).toEqual([
      { id: 'a', produitId: 13, besoinPersonnelId: null, nom: 'Lait', quantite: 2, coche: true },
      { id: 'b', produitId: null, besoinPersonnelId: 51, nom: 'BN CHOC X2', quantite: 1, coche: false },
    ]);
  });

  it('crée la liste puis y ajoute ses articles un par un', async () => {
    const creee = firstValueFrom(api.creerListe({
      nom: ' Barbecue ',
      ticketSourceId: 3,
      lignes: [
        { produitId: 13, nom: 'Lait', quantite: 2 },
        { produitId: null, besoinPersonnelId: 51, nom: 'BN CHOC X2', quantite: 1 },
      ],
    }));

    const creation = http.expectOne({ method: 'POST', url: '/api/v1/listes' });
    expect(creation.request.body).toEqual({ nom: 'Barbecue', ticketSourceId: 3 });
    creation.flush(listeDto(9));

    const premier = http.expectOne({ method: 'POST', url: '/api/v1/listes/9/lignes' });
    expect(premier.request.body).toEqual({ type: 'PRODUIT', referenceId: 13, quantite: 2, unite: 'ARTICLE' });
    premier.flush({ statut: 'AJOUTEE', ligneId: 'a', lignesCandidates: [], liste: listeDto(9) });

    const second = http.expectOne({ method: 'POST', url: '/api/v1/listes/9/lignes' });
    expect(second.request.body).toEqual({ type: 'BESOIN_PERSONNALISE', referenceId: 51, quantite: 1, unite: 'ARTICLE' });
    second.flush({ statut: 'AJOUTEE', ligneId: 'b', lignesCandidates: [], liste: listeDto(9, [ligneDto('b', 'BESOIN_PERSONNALISE', 51, 'BN CHOC X2')]) });

    expect((await creee).lignes.length).toBe(1);
  });

  it('fusionne avec la ligne proposée quand le back demande une confirmation', async () => {
    const liste = firstValueFrom(api.ajouter(1, [{ produitId: 13, nom: 'Lait', quantite: 1 }]));

    http.expectOne('/api/v1/listes/1/lignes')
      .flush({ statut: 'CONFIRMATION_REQUISE', ligneId: null, lignesCandidates: ['a'], liste: listeDto(1) });
    const confirmation = http.expectOne('/api/v1/listes/1/lignes');
    expect(confirmation.request.body).toEqual(expect.objectContaining({ decision: 'FUSIONNER', ligneAFusionner: 'a' }));
    confirmation.flush({ statut: 'FUSIONNEE', ligneId: 'a', lignesCandidates: [], liste: listeDto(1, [ligneDto('a', 'PRODUIT', 13, 'Lait', 3)]) });

    expect((await liste).lignes[0].quantite).toBe(3);
  });

  it('coche, archive et supprime par les routes de la liste', async () => {
    const cochee = firstValueFrom(api.cocher(1, 'a', true));
    const cocher = http.expectOne({ method: 'PATCH', url: '/api/v1/listes/1/lignes/a' });
    expect(cocher.request.body).toEqual({ coche: true });
    cocher.flush(listeDto(1));
    await cochee;

    const archivee = firstValueFrom(api.archiver(1));
    const archiver = http.expectOne({ method: 'PATCH', url: '/api/v1/listes/1' });
    expect(archiver.request.body).toEqual({ archivee: true });
    archiver.flush({ ...listeDto(1), archivee: true });
    expect((await archivee).archivee).toBe(true);

    const supprimee = firstValueFrom(api.supprimer(1));
    http.expectOne({ method: 'DELETE', url: '/api/v1/listes/1' }).flush(null);
    await supprimee;
  });
});
