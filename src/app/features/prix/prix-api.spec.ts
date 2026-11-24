import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PrixApi } from './prix-api';

describe('PrixApi', () => {
  function preparer() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return { api: TestBed.inject(PrixApi), http: TestBed.inject(HttpTestingController) };
  }

  it('demande le prix de référence d’un produit dans un magasin', () => {
    const { api, http } = preparer();

    api.prixDeReference(1, 30).subscribe();
    const requete = http.expectOne(
      'http://127.0.0.1:8080/api/v1/produits/1/magasins/30/prix-de-reference',
    );
    expect(requete.request.method).toBe('GET');
    requete.flush({});
    http.verify();
  });

  it('envoie une saisie de prix dans le corps de la requête', () => {
    const { api, http } = preparer();
    const saisie = {
      produitId: 1,
      magasinId: 30,
      prix: 1.09,
      contributeur: 'anonyme',
      confirmerMalgreAlerte: false,
    };

    api.saisir(saisie).subscribe();
    const requete = http.expectOne('http://127.0.0.1:8080/api/v1/releves');
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual(saisie);
    requete.flush({});
    http.verify();
  });

  it('cherche des produits et des magasins par le texte tapé', () => {
    const { api, http } = preparer();

    api.rechercherProduits('lait demi').subscribe();
    api.rechercherMagasins('clichy').subscribe();
    http
      .expectOne(
        (req) => req.url.endsWith('/produits') && req.params.get('recherche') === 'lait demi',
      )
      .flush([]);
    http
      .expectOne((req) => req.url.endsWith('/magasins') && req.params.get('recherche') === 'clichy')
      .flush([]);
    http.verify();
  });
});
