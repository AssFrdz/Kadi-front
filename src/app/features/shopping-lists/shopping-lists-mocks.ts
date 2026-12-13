import { LigneListe, ListeCourses } from './shopping-list.model';

const ligne = (produitId: number, nom: string, quantite = 1, coche = false): LigneListe =>
  ({ id: `ligne-${produitId}`, produitId, nom, quantite, coche });

/** Listes de démonstration, pour les tests des écrans. */
export const LISTES_MOCK: readonly ListeCourses[] = [
  {
    id: 1,
    nom: 'Courses semaine prochaine',
    principale: false,
    dateCreation: '2026-12-12T18:10:00',
    archivee: false,
    ticketSourceId: 3,
    lignes: [
      ligne(13, 'Lait demi-écrémé 1 L', 2, true),
      ligne(11, 'Coca-Cola Zero Sugar 1,5 L'),
      ligne(22, 'Pâte à tartiner Nutella 400 g'),
      ligne(21, 'Baguette tradition', 1, true),
      ligne(17, 'BN goûters chocolat x 16'),
    ],
  },
  {
    id: 2,
    nom: 'Barbecue',
    principale: false,
    dateCreation: '2026-12-08T09:30:00',
    archivee: false,
    ticketSourceId: null,
    lignes: [
      ligne(101, 'Saucisses de Toulouse x 6', 2),
      ligne(102, 'Merguez x 8'),
      ligne(103, 'Pain à burger x 6'),
      ligne(104, 'Ketchup 560 g'),
      ligne(105, 'Moutarde de Dijon 210 g'),
      ligne(106, 'Salade iceberg'),
      ligne(107, 'Tomates grappe 1 kg'),
      ligne(108, 'Chips nature 300 g', 2),
      ligne(20, 'Coca-Cola Zero Sugar 33 cl', 6),
      ligne(109, 'Charbon de bois 5 kg'),
      ligne(110, 'Assiettes carton x 50'),
      ligne(111, 'Glaçons 2 kg'),
    ],
  },
  {
    id: 3,
    nom: 'Courses Noël',
    principale: false,
    dateCreation: '2026-12-01T20:45:00',
    archivee: false,
    ticketSourceId: null,
    lignes: [
      'Chapon fermier', 'Foie gras 180 g', 'Saumon fumé x 4', 'Huîtres n° 3 x 24', 'Bûche glacée', 'Marrons au naturel',
      'Pommes de terre grenaille', 'Haricots verts extra-fins', 'Champagne brut', 'Jus de pomme 1 L', 'Clémentines 1 kg',
      'Chocolats assortis', 'Pain de mie brioché', 'Beurre doux 250 g', 'Crème fraîche 20 cl', 'Fromage à raclette',
      'Serviettes de Noël', 'Bougies',
    ].map((nom, i) => ligne(200 + i, nom, 1, i < 4)),
  },
  {
    id: 4,
    nom: 'Rentrée de novembre',
    principale: false,
    dateCreation: '2026-11-03T11:00:00',
    archivee: true,
    ticketSourceId: null,
    lignes: [
      ligne(12, 'Pâtes Fusilli 500 g', 3, true),
      ligne(15, 'Yaourt nature brassé 4 x 125 g', 2, true),
      ligne(19, 'Mouchoirs étui x 15', 1, true),
    ],
  },
];
