import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OuAcheterApi } from './ou-acheter-api';

describe('OuAcheterApi', () => {
  function preparer() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return { api: TestBed.inject(OuAcheterApi), http: TestBed.inject(HttpTestingController) };
  }

  it('n’envoie pas de déplacement quand le trajet n’est pas compté', () => {
    const { api, http } = preparer();

    api
      .comparer({ produitId: 7, latitude: 48.904, longitude: 2.306, rayonKm: 5, deplacement: { mode: 'AUCUN' } })
      .subscribe();
    const requete = http.expectOne((r) => r.url === '/api/v1/produits/7/ou-acheter');
    expect(requete.request.method).toBe('GET');
    expect(requete.request.params.keys().sort()).toEqual(['latitude', 'longitude', 'rayonKm']);
    expect(requete.request.params.get('rayonKm')).toBe('5');
    requete.flush({ retenus: [], ecartes: [] });
    http.verify();
  });

  it('envoie la consommation et le prix du litre en voiture', () => {
    const { api, http } = preparer();

    api
      .comparer({
        produitId: 7,
        latitude: 48.904,
        longitude: 2.306,
        rayonKm: 10,
        deplacement: { mode: 'VOITURE', litresAux100Km: 6, prixDuLitre: 1.9 },
      })
      .subscribe();
    const params = http.expectOne((r) => r.url === '/api/v1/produits/7/ou-acheter').request.params;
    expect(params.get('deplacement')).toBe('VOITURE');
    expect(params.get('litresAux100Km')).toBe('6');
    expect(params.get('prixDuLitre')).toBe('1.9');
    http.verify();
  });
});
