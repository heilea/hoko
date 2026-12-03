/**
 * Tests du site web d'une vitrine pro (SPEC.md, section 4 sexies) : adresse acceptée, libellé
 * du bouton, vérification par l'administrateur. Le comportement de la base a aussi été vérifié
 * sur la démo, dans une transaction annulée.
 *
 * Lancer : npm test (depuis le dossier web)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { libelleSite, lireGesteVitrine, lireSite, validerVitrine } from "../src/lib/vitrine";

describe("adresse du site", () => {
  test("acceptée : https, site ou page Facebook", () => {
    expect(lireSite("https://www.facebook.com/fare.plomberie")).toBe("https://www.facebook.com/fare.plomberie");
    expect(lireSite("  https://fare-plomberie.pf  ")).toBe("https://fare-plomberie.pf");
    expect(lireSite("https://exemple.com/page?ref=hoko#contact")).toBe("https://exemple.com/page?ref=hoko#contact");
  });

  test("vide : pas de lien", () => {
    expect(lireSite("")).toBe("");
    expect(lireSite("   ")).toBe("");
    expect(lireSite(undefined)).toBe("");
  });

  test("refusée : pas https, lien piégé, identifiants cachés, espaces, trop long", () => {
    for (const adresse of [
      "http://exemple.com",
      "facebook.com/page",
      "javascript:alert(1)",
      "https://user:mdp@exemple.com",
      "https://exemple.com/a b",
      'https://exemple.com/"><script>',
      "https://localhost",
      `https://exemple.com/${"a".repeat(300)}`,
    ]) {
      expect(lireSite(adresse), adresse).toBeNull();
    }
  });

  test("le formulaire signale une adresse refusée", () => {
    const saisie = { secteur: "", ile: "", commune: "", presentation: "", horaires: "", site: "facebook.com/page" };
    const resultat = validerVitrine(saisie);
    expect(resultat.ok).toBe(false);
    expect(resultat.erreurs.site).toMatch(/https:\/\//);
  });
});

describe("bouton de la vitrine", () => {
  test("« Voir sur Facebook » pour une page Facebook, sinon « Voir le site web »", () => {
    expect(libelleSite("https://www.facebook.com/fare.plomberie")).toBe("Voir sur Facebook");
    expect(libelleSite("https://m.facebook.com/fare")).toBe("Voir sur Facebook");
    expect(libelleSite("https://fb.com/fare")).toBe("Voir sur Facebook");
    expect(libelleSite("https://fare-plomberie.pf")).toBe("Voir le site web");
    expect(libelleSite("https://facebook.com.arnaque.com")).toBe("Voir le site web");
  });

  test("nouvel onglet, sans recommandation pour Google", () => {
    const page = readFileSync(join(import.meta.dirname, "..", "src", "app", "pros", "[slug]", "page.tsx"), "utf8");
    expect(page).toContain('target="_blank" rel="noopener noreferrer nofollow ugc"');
  });

  test("gestes de l'administrateur sur le lien", () => {
    expect(lireGesteVitrine("valider_lien")).toBe("valider_lien");
    expect(lireGesteVitrine("refuser_lien")).toBe("refuser_lien");
    expect(lireGesteVitrine("autre")).toBeNull();
  });
});

describe("site web : règles de la base", () => {
  const dossier = join(import.meta.dirname, "..", "supabase", "migrations");
  const migration = readdirSync(dossier)
    .filter((nom) => nom.endsWith("_site_vitrine.sql"))
    // Fins de ligne Windows ou Unix selon la copie de Git
    .map((nom) => readFileSync(join(dossier, nom), "utf8").replace(/\r\n/g, "\n"))
    .join("\n");

  test("le lien proposé reste privé, seul le lien vérifié est public", () => {
    expect(migration).toContain("alter table public.shop_private\n  add column site_propose text");
    expect(migration).toContain("alter table public.shops\n  add column site_web text");
  });

  test("un nouveau lien retire l'ancien en attendant la vérification", () => {
    expect(migration).toContain("update public.shops set site_web = null where id = s.id;\n  update public.shop_private set site_propose = net");
  });

  test("seul l'administrateur valide, le public ne propose rien", () => {
    expect(migration).toContain("elsif geste = 'valider_lien' then");
    expect(migration).toContain("revoke execute on function public.proposer_site(text) from public, anon;");
  });
});
