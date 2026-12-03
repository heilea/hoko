/**
 * Purge des photos des annonces terminées (SPEC.md, section 4 quinquies) : règles pures.
 *
 * La règle des 30 jours vit dans la base (fonctions `photos_a_purger` et
 * `retirer_photos_purgees`). Ici : qui a le droit de lancer la purge, et quels fichiers effacer.
 */
import { cheminVignette } from "./photos";

/** Photos demandées à la base à chaque tour. */
export const PURGE_PAR_TOUR = 200;
/** Tours au plus par appel : 2 000 photos par jour, assez pour rattraper un retard. */
export const PURGE_TOURS_MAX = 10;

/**
 * Vercel appelle la purge avec l'en-tête `Authorization: Bearer <CRON_SECRET>`. Sans secret
 * configuré, personne n'est autorisé. Comparaison en temps constant : la durée de la réponse
 * ne trahit pas le secret.
 */
export function purgeAutorisee(entete: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < 16 || !entete) return false;
  const attendu = `Bearer ${secret}`;
  if (entete.length !== attendu.length) return false;
  let difference = 0;
  for (let i = 0; i < attendu.length; i++) difference |= entete.charCodeAt(i) ^ attendu.charCodeAt(i);
  return difference === 0;
}

/** Fichiers à effacer pour ces photos : la grande image et sa vignette. */
export function fichiersDesPhotos(chemins: string[]): string[] {
  return chemins.flatMap((chemin) => [chemin, cheminVignette(chemin)]);
}
