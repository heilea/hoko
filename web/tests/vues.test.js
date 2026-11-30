/**
 * Tests des vues d'une annonce (SPEC.md, section 4 nonies). Le comportement de la base a aussi
 * été vérifié sur la démo, dans une transaction annulée.
 *
 * Lancer : npm test (depuis le dossier web)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { versSuivi } from "../src/lib/accounts";
import { ECART_DOUBLON_MS, vueACompter } from "../src/lib/vues";

describe("compter une vue", () => {
  const t = Date.parse("2026-11-29T10:00:00Z");

  test("premier affichage et rechargement : comptés", () => {
    expect(vueACompter("12", t, null)).toBe(true);
    // Un rechargement remet la mémoire de l'onglet à zéro : derniere = null
    expect(vueACompter("12", t + 5000, null)).toBe(true);
  });

  test("double affichage de React en développement : compté une fois", () => {
    expect(vueACompter("12", t + ECART_DOUBLON_MS - 1, { id: "12", a: t })).toBe(false);
    expect(vueACompter("12", t + ECART_DOUBLON_MS, { id: "12", a: t })).toBe(true);
  });

  test("passage à une autre annonce : compté", () => {
    expect(vueACompter("13", t + 10, { id: "12", a: t })).toBe(true);
  });

  test("le compteur est sur la page de l'annonce", () => {
    const page = readFileSync(join(import.meta.dirname, "..", "src", "app", "annonces", "[id]", "page.tsx"), "utf8");
    expect(page).toContain("<CompteurVue annonceId={annonce.id} />");
  });
});

describe("vues dans l'espace annonceur", () => {
  const ligne = { id: 7, titre: "Va'a", prix_xpf: 1000, statut: "active", boost_jusqu_au: null, motif_refus: null, expire_le: null, categories: null };

  test("lues dans la base, 0 sans vue", () => {
    expect(versSuivi({ ...ligne, listing_vues: { vues: 42 } }, Date.now()).vues).toBe(42);
    expect(versSuivi({ ...ligne, listing_vues: null }, Date.now()).vues).toBe(0);
    expect(versSuivi(ligne, Date.now()).vues).toBe(0);
  });
});

describe("vues : règles de la base", () => {
  const dossier = join(import.meta.dirname, "..", "supabase", "migrations");
  const migration = readdirSync(dossier)
    .filter((nom) => nom.endsWith("_vues.sql"))
    .map((nom) => readFileSync(join(dossier, nom), "utf8"))
    .join("\n");

  test("seul le serveur compte, l'annonceur lit les siennes", () => {
    expect(migration).toContain("revoke execute on function public.compter_vue(bigint) from public, anon, authenticated;");
    expect(migration).toContain("grant execute on function public.compter_vue(bigint) to service_role;");
    expect(migration).toContain("l.user_id = (select auth.uid())");
    expect(migration).not.toMatch(/for (insert|update|delete|all)/);
  });

  test("seules les annonces en ligne sont comptées", () => {
    expect(migration).toContain("and l.statut = 'active'");
    expect(migration).toContain("and (l.expire_le is null or l.expire_le > now())");
    expect(migration).toContain("and (l.shop_id is null or (s.statut = 'actif' and s.verifie))");
  });
});
