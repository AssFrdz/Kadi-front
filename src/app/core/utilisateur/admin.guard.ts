import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { UtilisateurCourantService } from './utilisateur-courant.service';

/** Réserve une route aux administrateurs ; les autres reviennent à l'accueil. */
export const adminGuard: CanMatchFn = () =>
  inject(UtilisateurCourantService).estAdmin() || inject(Router).createUrlTree(['/']);
