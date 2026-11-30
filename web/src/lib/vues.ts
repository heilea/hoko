/**
 * Vues d'une annonce (SPEC.md, section 4 nonies) : règle pure, sans accès à la base.
 *
 * Une vue = un affichage de la page dans un navigateur ; un rechargement compte de nouveau.
 * Seul garde-fou : en développement, React affiche deux fois chaque composant pour repérer les
 * erreurs. Le même affichage vu deux fois à moins d'une seconde d'écart n'est compté qu'une fois.
 */
export const ECART_DOUBLON_MS = 1000;

export type DerniereVue = { id: string; a: number } | null;

/** Vrai si cet affichage doit être compté. */
export function vueACompter(id: string, maintenant: number, derniere: DerniereVue): boolean {
  return !derniere || derniere.id !== id || maintenant - derniere.a >= ECART_DOUBLON_MS;
}
