/**
 * Page où renvoyer quelqu'un après un lien reçu par e-mail.
 * Seules les adresses internes au site sont acceptées : un lien piégé ne peut pas renvoyer
 * vers un autre site (« //exemple.com », « https://… », « /\exemple.com »).
 */
export function cheminDeRetour(suite: string | null | undefined, parDefaut = "/compte"): string {
  if (!suite || !/^\/(?![/\\])[^\s\\]*$/.test(suite)) return parDefaut;
  return suite;
}

/** Message à afficher sur la page de connexion quand un lien reçu par e-mail n'a pas ouvert de session. */
export type EchecLien = "confirmee" | "lien-mdp" | "lien";

/**
 * Supabase vérifie le lien avant de renvoyer vers le site avec un `code` : à l'inscription, un
 * `code` reçu prouve que l'adresse est déjà confirmée, même si le site n'a pas pu ouvrir la
 * session (lien ouvert dans un autre navigateur que celui de la demande). Pas de faux message
 * d'erreur dans ce cas : on invite simplement à se connecter.
 */
export function echecLien(suite: string, avecCode: boolean): EchecLien {
  if (suite === "/mot-de-passe/nouveau") return "lien-mdp";
  return avecCode ? "confirmee" : "lien";
}
