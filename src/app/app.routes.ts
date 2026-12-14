import { Routes } from '@angular/router';
import { adminGuard } from './core/utilisateur/admin.guard';

/**
 * Navigation organisée par usage : listes, historique d'achats, catalogue, prix.
 * L'import de ticket est une action de l'historique (/historique/import), pas une entrée de menu.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Kadi — Les bons comptes font les bonnes courses',
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.Accueil),
  },
  {
    path: 'shopping-lists',
    pathMatch: 'full',
    title: 'Mes listes — Kadi',
    loadComponent: () =>
      import('./features/shopping-lists/mes-listes/mes-listes-page').then((m) => m.MesListesPageComponent),
  },
  {
    path: 'shopping-lists/:id',
    title: 'Ma liste — Kadi',
    loadComponent: () =>
      import('./features/shopping-lists/liste-detail/liste-detail-page').then((m) => m.ListeDetailPageComponent),
  },
  {
    path: 'historique',
    pathMatch: 'full',
    title: 'Historique des achats — Kadi',
    loadComponent: () =>
      import('./features/ticket/historique/tickets-historique-page').then((m) => m.TicketsHistoriquePageComponent),
  },
  {
    path: 'historique/import',
    title: 'Importer un ticket — Kadi',
    loadComponent: () =>
      import('./features/ticket/import/ticket-import-page').then((m) => m.TicketImportPageComponent),
  },
  {
    path: 'historique/:id',
    title: 'Ticket d’achat — Kadi',
    loadComponent: () =>
      import('./features/ticket/detail/ticket-detail-page').then((m) => m.TicketDetailPageComponent),
  },
  {
    path: 'catalogue',
    title: 'Catalogue — Kadi',
    loadComponent: () => import('./features/catalogue/catalogue').then((m) => m.Catalogue),
  },
  {
    path: 'liste',
    title: 'Ma liste — Kadi',
    loadComponent: () => import('./features/liste/liste').then((m) => m.Liste),
  },
  {
    path: 'prix',
    title: 'Le prix d’un produit — Kadi',
    loadComponent: () => import('./features/prix/prix').then((m) => m.Prix),
  },
  {
    path: 'prix/ajouter',
    title: 'Ajouter un prix — Kadi',
    loadComponent: () => import('./features/prix/ajouter-prix').then((m) => m.AjouterPrix),
  },
  {
    path: 'ou-acheter',
    title: 'Où acheter ce produit — Kadi',
    loadComponent: () => import('./features/ou-acheter/ou-acheter').then((m) => m.OuAcheter),
  },
  {
    path: 'moderation',
    title: 'Modération — Kadi',
    loadComponent: () => import('./features/moderation/moderation').then((m) => m.Moderation),
  },
  {
    path: 'prix/recents',
    title: 'Prix récents — Kadi',
    loadComponent: () => import('./features/prix/prix-page').then((m) => m.PrixPageComponent),
  },
  {
    path: 'admin/rapprochements',
    title: 'Rapprochements à valider — Kadi',
    canMatch: [adminGuard],
    loadComponent: () =>
      import('./features/admin/rapprochements/admin-rapprochements-page').then((m) => m.AdminRapprochementsPageComponent),
  },
  {
    path: 'charte',
    title: 'Charte visuelle — Kadi',
    loadComponent: () => import('./features/charte/charte').then((m) => m.Charte),
  },
  // Anciennes adresses de l'import de tickets (F4), avant que l'historique d'achats ne devienne la porte d'entrée.
  { path: 'tickets', pathMatch: 'full', redirectTo: 'historique' },
  { path: 'tickets/import', redirectTo: 'historique/import' },
  { path: 'tickets/:id', redirectTo: 'historique/:id' },
  { path: '**', redirectTo: '' },
];
