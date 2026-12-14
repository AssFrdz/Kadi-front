/**
 * Chemin relatif : en développement, `ng serve` relaie /api vers le back (proxy.conf.json).
 * Le navigateur reste sur la même origine, quel que soit le port du front : pas de CORS à configurer.
 */
export const BASE_API = '/api/v1';
