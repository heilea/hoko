/**
 * Tests de la purge des photos (SPEC.md, section 4 quinquies) : qui peut la lancer, quels
 * fichiers sont effacés, et règle des 30 jours dans la base. Le comportement de la base a aussi
 * été vérifié sur la démo, dans une transaction annulée.
 *
 * Lancer : npm test (depuis le dossier web)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { fichiersDesPhotos, purgeAutorisee } from "../src/lib/purge";

const secret = "un-secret-assez-long-123";

describe("lancer la purge", () => {
  test("seulement avec le bon secret", () => {
    expect(purgeAutorisee(`Bearer ${secret}`, secret)).toBe(true);
    expect(purgeAutorisee(`Bearer ${secret}x`, secret)).toBe(false);
    expect(purgeAutorisee("Bearer autre-secret-assez-long", secret)).toBe(false);
    expect(purgeAutorisee(secret, secret)).toBe(false);
    expect(purgeAutorisee(null, secret)).toBe(false);
  });

  test("sans secret configuré, ou trop court, personne", () => {
    expect(purgeAutorisee("Bearer ", undefined)).toBe(false);
    expect(purgeAutorisee("Bearer undefined", undefined)).toBe(false);
    expect(purgeAutorisee("Bearer ", "")).toBe(false);
    expect(purgeAutorisee("Bearer court", "court")).toBe(false);
  });
});

test("la grande image et sa vignette sont effacées", () => {
  expect(fichiersDesPhotos(["u/1/a.jpg", "u/2/b.jpg"])).toEqual(["u/1/a.jpg", "u/1/a-v.jpg", "u/2/b.jpg", "u/2/b-v.jpg"]);
});

describe("purge : règles de la base", () => {
  const dossier = join(import.meta.dirname, "..", "supabase", "migrations");
  const migration = readdirSync(dossier)
    .filter((nom) => nom.endsWith("_purge_photos.sql"))
    .map((nom) => readFileSync(join(dossier, nom), "utf8"))
    .join("\n");

  test("30 jours après la fin : vendue ou retirée, refusée, expirée", () => {
    expect(migration).toContain("when statut in ('vendue', 'retiree') then termine_le");
    expect(migration).toContain("when statut = 'refusee' then modere_le");
    expect(migration).toContain("when statut = 'active' and expire_le <= now() then expire_le");
    expect(migration.match(/< now\(\) - interval '30 days'/g)).toHaveLength(2);
  });

  test("seul le serveur (clé secrète) appelle la purge", () => {
    expect(migration).toContain("revoke execute on function public.photos_a_purger(int) from public, anon, authenticated;");
    expect(migration).toContain("revoke execute on function public.retirer_photos_purgees(bigint[]) from public, anon, authenticated;");
  });

  test("Vercel lance la purge une fois par jour", () => {
    const vercel = JSON.parse(readFileSync(join(import.meta.dirname, "..", "vercel.json"), "utf8"));
    expect(vercel.crons).toEqual([{ path: "/api/purge-photos", schedule: "0 13 * * *" }]);
  });
});
