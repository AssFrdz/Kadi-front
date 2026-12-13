import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { TicketApiService } from './ticket-api';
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

describe('TicketApiService (simulé)', () => {
  let api: TicketApiService;

  beforeEach(() => {
    vi.useFakeTimers();
    api = TestBed.inject(TicketApiService);
  });

  afterEach(() => vi.useRealTimers());

  async function attendre<T>(flux: Observable<T>): Promise<T> {
    const resultat = firstValueFrom(flux);
    await vi.advanceTimersByTimeAsync(5000);
    return resultat;
  }

  it('importe un ticket puis le relit par son identifiant', async () => {
    const importe = await attendre(api.uploadTicket({ fichier: fichier('LAIT 1,85', 'text/plain'), reutiliserPrix: false, reutiliserCatalogue: false }));
    const relu = await attendre(api.getTicket(importe.id));
    expect(relu.lignes.length).toBe(importe.lignes.length);
  });

  it('rejette un format non supporté avec le statut 415 du back', async () => {
    const echec = firstValueFrom(
      api.uploadTicket({ fichier: fichier('x', 'application/pdf'), reutiliserPrix: false, reutiliserCatalogue: false }),
    ).catch((erreur: unknown) => erreur);
    await vi.advanceTimersByTimeAsync(5000);
    const erreur = await echec;
    expect(erreur).toBeInstanceOf(HttpErrorResponse);
    expect((erreur as HttpErrorResponse).status).toBe(415);
  });

  it('accepter la correction 185 → 1,85 rend le ticket cohérent', async () => {
    const ticket = await attendre(api.getTicket(1));
    expect(ticket.coherent).toBe(false);
    const corrige = await attendre(api.corrigerLigne(1, ticket.correction!.rang, ticket.correction!.corrige));
    expect(corrige.totalCalcule).toBe(9.59);
    expect(corrige.coherent).toBe(true);
    expect(corrige.correction).toBeNull();
  });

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
