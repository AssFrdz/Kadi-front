import { ilYA, NIVEAUX, prixEnEuros } from './libelles';

describe('libellés du prix fiable', () => {
  it('écrit un prix en euros à la française, avec son unité', () => {
    // Intl sépare le nombre et le symbole par une espace insécable
    expect(prixEnEuros(1.09)).toMatch(/^1,09\s€$/);
    expect(prixEnEuros(13.96, 'KILOGRAMME')).toMatch(/^13,96\s€ \/ kg$/);
  });

  it('dit depuis quand un relevé a été fait', () => {
    const maintenant = new Date('2026-11-24T12:00:00Z');
    expect(ilYA('2026-11-24T08:00:00Z', maintenant)).toBe('aujourd’hui');
    expect(ilYA('2026-11-23T10:00:00Z', maintenant)).toBe('hier');
    expect(ilYA('2026-11-12T12:00:00Z', maintenant)).toBe('il y a 12 jours');
  });

  it('associe chaque niveau de confiance à sa pastille de la charte', () => {
    expect(NIVEAUX.ELEVEE.pastille).toBe('pastille');
    expect(NIVEAUX.MOYENNE.pastille).toContain('pastille--beurre');
    expect(NIVEAUX.FAIBLE.pastille).toContain('pastille--tomate');
  });
});
