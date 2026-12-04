/**
 * Recherche tolérante (migration recherche_mots, tour UX du 3 décembre 2026). Le comportement
 * a été vérifié sur la démo : « voiture » et « moto » trouvent les véhicules, « scooter papeete »
 * trouve le scooter de Papeete, « pirogue  carbone » ignore l'espace en trop.
 *
 * Lancer : npm test (depuis le dossier web)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { categories } from "../src/lib/data";

const dossier = join(import.meta.dirname, "..", "supabase", "migrations");
const migration = readdirSync(dossier)
  .filter((nom) => nom.endsWith("_recherche_mots.sql"))
  .map((nom) => readFileSync(join(dossier, nom), "utf8").replace(/\r\n/g, "\n"))
  .join("\n");

describe("recherche : règles de la base", () => {
  test("chaque mot est cherché séparément, 6 au plus", () => {
    expect(migration).toContain("regexp_split_to_array(private.sans_accents(trim(recherche)), '\\s+')");
    expect(migration).toContain("where m <> '' limit 6");
  });

  test("la description de l'annonce et celle de la catégorie comptent", () => {
    expect(migration).toContain("a.titre || ' ' || a.description || ' ' || a.commune || ' ' || a.ile");
    expect(migration).toContain("private.sans_accents(c.nom || ' ' || c.description)");
  });

  test("les annonces qui contiennent les mots passent avant celles trouvées par leur catégorie", () => {
    expect(migration).toContain("order by n.directe desc, l.created_at desc");
  });

  test("% et _ restent cherchés tels quels", () => {
    expect(migration).toContain("replace(replace(replace(m, '\\', '\\\\'), '%', '\\%'), '_', '\\_')");
  });
});

test("la catégorie Véhicules annonce aussi les motos, comme dans la base", () => {
  const vehicules = categories.find((c) => c.slug === "vehicules");
  expect(vehicules?.description).toContain("motos");
  expect(migration).toContain("'Voitures, motos, scooters, pick-up et pièces détachées.'");
});
