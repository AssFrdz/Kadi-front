import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { TicketApiService } from './ticket-api';
import { TicketDetailDto, TicketImporteDto } from './ticket-dto';
import { verifierFichier } from './ticket.model';

function fichier(contenu: string, type: string, nom = 'ticket.txt'): File {
  return new File(contenu ? [contenu] : [], nom, { type });
}

describe('verifierFichier', () => {
  it('accepte une photo PNG ou JPEG et un texte', () => {
    expect(verifierFichier(fichier('x', 'image/png'))).toBeNull();
    expect(verifierFichier(fichier('x', 'image/jpeg'))).toBeNull();
    expect(verifierFichier(fichier('COCA 1,99', 'text/plain'))).toBeNull();
  });

  it('refuse un fichier vide ou un format non supporté', () => {
    expect(verifierFichier(fichier('', 'text/plain'))).toContain('vide');
    expect(verifierFichier(fichier('%PDF', 'application/pdf'))).toContain('Format non supporté');
  });
});

describe('TicketApiService, modération simulée', () => {
  let api: TicketApiService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(TicketApiService);
  });

  afterEach(() => vi.useRealTimers());

  async function attendre<T>(flux: Observable<T>): Promise<T> {
    const resultat = firstValueFrom(flux);
    await vi.advanceTimersByTimeAsync(5000);
    return resultat;
  }

  it('refuser une proposition la range parmi les produits inconnus', async () => {
    const refusee = await attendre(api.refuser(101));
    expect(refusee.etat).toBe('INCONNUE');
    expect(refusee.produitPropose).toBeNull();
    const liste = await attendre(api.getRapprochements());
    expect(liste.find((r) => r.ligneId === 101)?.etat).toBe('INCONNUE');
  });

  it('associer un produit valide la ligne et la retire de la modération', async () => {
    const associee = await attendre(api.associerProduit(104, 17));
    expect(associee.etat).toBe('VALIDEE');
    const liste = await attendre(api.getRapprochements());
    expect(liste.some((r) => r.ligneId === 104)).toBe(false);
  });
});

/** Réponse de POST /tickets pour un ticket dont le prix « 185 » a été corrigé en 1,85 par le back. */
const IMPORTE: TicketImporteDto = {
  id: 42,
  magasin: { id: 7, nom: 'Super Kadi Demo' },
  prixPartages: false,
  message: null,
  nomMagasinLu: 'SUPER KADI DEMO',
  acheteLe: '2026-12-12T17:05:00',
  numeroTicket: '0042',
  totalImprime: 3.84,
  totalCalcule: 3.84,
  coherent: true,
  correction: { rang: 1, lu: '185', corrige: 1.85 },
  rangsSuspects: [],
  lignesNonReconnues: ['TEL 01 23 45 67 89'],
  lignes: [
    { rang: 1, libelle: 'COCA ZERO 15L', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '185', montant: 1.85,
      produitId: 11, produitLibelle: 'Coca-Cola Zero Sugar 1,5 L', score: 0.72, etat: 'A_VALIDER' },
    { rang: 2, libelle: 'BN CHOC X2', quantite: 1, prixUnitaire: null, remise: 0, montantLu: '1,99', montant: 1.99,
      produitId: null, produitLibelle: null, score: 0.41, etat: 'INCONNUE' },
  ],
};

const DETAIL: TicketDetailDto = {
  ticket: {
    id: 42, magasinId: 7, magasinNom: 'Super Kadi Demo', acheteLe: '2026-12-12T17:05:00', total: 3.84,
    nombreLignes: 2, aValider: 2, reutiliserPrix: false, reutiliserCatalogue: false, importeLe: '2026-12-13T10:00:00Z',
  },
  lignes: IMPORTE.lignes,
};

describe('TicketApiService, import et lecture par le back', () => {
  let api: TicketApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(TicketApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function importer(): Promise<void> {
    const importe = firstValueFrom(
      api.uploadTicket({ fichier: fichier('COCA 185', 'text/plain'), reutiliserPrix: true, reutiliserCatalogue: false }),
    );
    const requete = http.expectOne('/api/v1/tickets');
    const corps = requete.request.body as FormData;
    expect(requete.request.method).toBe('POST');
    expect(corps.get('fichier')).toBeInstanceOf(File);
    expect(corps.get('reutiliserPrix')).toBe('true');
    expect(corps.get('reutiliserCatalogue')).toBe('false');
    requete.flush(IMPORTE, { status: 201, statusText: 'Created' });
    expect((await importe).nomMagasinLu).toBe('Super Kadi Demo');
  }

  it('envoie le fichier et les deux cases en multipart à POST /tickets', importer);

  it('relit le ticket et garde la correction proposée à l’import', async () => {
    await importer();
    const relu = firstValueFrom(api.getTicket(42));
    http.expectOne('/api/v1/tickets/42').flush(DETAIL);

    const ticket = await relu;
    expect(ticket.lignes.map((l) => l.etat)).toEqual(['A_VALIDER', 'INCONNUE']);
    expect(ticket.correction).toEqual({ rang: 1, lu: '185', corrige: 1.85 });
    expect(ticket.numeroTicket).toBe('0042');
  });

  it('sans import dans la session, le ticket relu n’a ni correction ni lignes suspectes', async () => {
    const relu = firstValueFrom(api.getTicket(42));
    http.expectOne('/api/v1/tickets/42').flush(DETAIL);

    const ticket = await relu;
    expect(ticket.correction).toBeNull();
    expect(ticket.totalCalcule).toBe(3.84);
    expect(ticket.coherent).toBe(true);
  });

  it('transmet l’erreur problem+json du back (409 : ticket déjà importé)', async () => {
    const echec = firstValueFrom(
      api.uploadTicket({ fichier: fichier('COCA 185', 'text/plain'), reutiliserPrix: false, reutiliserCatalogue: false }),
    ).catch((erreur: unknown) => erreur);
    http.expectOne('/api/v1/tickets').flush(
      { title: 'Ticket déjà importé', detail: 'Ce ticket a déjà été importé' },
      { status: 409, statusText: 'Conflict' },
    );

    const erreur = (await echec) as HttpErrorResponse;
    expect(erreur.status).toBe(409);
    expect(erreur.error.detail).toBe('Ce ticket a déjà été importé');
  });

  it('accepter la correction la retire du ticket', async () => {
    await importer();
    const corrige = await firstValueFrom(api.corrigerLigne(42, 1, 1.85));
    expect(corrige.correction).toBeNull();
    expect(corrige.coherent).toBe(true);
  });
});
