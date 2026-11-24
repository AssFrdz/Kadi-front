const CLE = 'kadi.contributeur';
let identifiantDeSession: string | null = null;

/**
 * L'identifiant anonyme de ce navigateur, créé une fois puis réutilisé.
 * C'est lui qui permet au back de compter les témoins (un contributeur = une voix).
 * Sans stockage disponible (navigation privée), un identifiant est créé pour la session.
 */
export function contributeurAnonyme(): string {
  try {
    const existant = localStorage.getItem(CLE);
    if (existant) {
      return existant;
    }
    const nouveau = crypto.randomUUID();
    localStorage.setItem(CLE, nouveau);
    return nouveau;
  } catch {
    identifiantDeSession ??= crypto.randomUUID();
    return identifiantDeSession;
  }
}
