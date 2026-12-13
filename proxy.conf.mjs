/**
 * En développement, `ng serve` relaie /api vers le back : le navigateur reste sur la même origine.
 * L'en-tête Origin est retiré, sinon le back appliquerait sa liste d'origines autorisées (4200 seulement)
 * aux requêtes POST, PATCH et DELETE, et le front échouerait dès qu'il tourne sur un autre port.
 */
export default {
  '/api': {
    target: 'http://127.0.0.1:8080',
    secure: false,
    changeOrigin: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (requete) => requete.removeHeader('origin'));
    },
  },
};
