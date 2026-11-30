"use server";

/**
 * Vues d'une annonce (SPEC.md, section 4 nonies). La base ne compte que les annonces en ligne ;
 * une erreur est notée sans gêner le visiteur.
 */
import { idAnnonceValide } from "@/lib/annonces";
import { serveurSecret } from "@/lib/visiteur-serveur";

export async function noterVue(annonceId: string): Promise<void> {
  if (typeof annonceId !== "string" || !idAnnonceValide(annonceId)) return;
  const supabase = serveurSecret();
  if (!supabase) return;
  const { error } = await supabase.rpc("compter_vue", { annonce_id: Number(annonceId) });
  if (error) console.error("Vue non comptée :", error.code);
}
