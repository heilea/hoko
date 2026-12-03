/**
 * Purge quotidienne des photos des annonces terminées depuis plus de 30 jours
 * (SPEC.md, section 4 quinquies).
 *
 * Appelée une fois par jour par une tâche planifiée Vercel (vercel.json), avec l'en-tête
 * `Authorization: Bearer <CRON_SECRET>` ; toute autre requête reçoit « 401 ». La base donne la
 * liste des photos (`photos_a_purger`), le site efface les fichiers du stockage, puis la base
 * retire les lignes (`retirer_photos_purgees`, qui revérifie la règle). Si l'effacement des
 * fichiers échoue, les lignes restent : la purge du lendemain recommence.
 */
import { NextResponse, type NextRequest } from "next/server";
import { fichiersDesPhotos, PURGE_PAR_TOUR, PURGE_TOURS_MAX, purgeAutorisee } from "@/lib/purge";
import { stockagePhotos } from "@/lib/supabase-stockage";
import { serveurSecret } from "@/lib/visiteur-serveur";

export async function GET(request: NextRequest) {
  if (!purgeAutorisee(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ erreur: "non autorisé" }, { status: 401 });
  }

  const supabase = serveurSecret();
  const stockage = stockagePhotos();
  if (!supabase || !stockage) return NextResponse.json({ erreur: "Supabase non configuré" }, { status: 500 });

  let effacees = 0;
  for (let tour = 0; tour < PURGE_TOURS_MAX; tour++) {
    const { data: photos, error } = await supabase.rpc("photos_a_purger", { nombre: PURGE_PAR_TOUR });
    if (error) {
      console.error("Purge : liste refusée par la base :", error.code);
      return NextResponse.json({ erreur: "base", effacees }, { status: 500 });
    }
    if (!photos?.length) break;

    const { error: erreurStockage } = await stockage.remove(fichiersDesPhotos(photos.map((p) => p.chemin)));
    if (erreurStockage) {
      console.error("Purge : fichiers non effacés :", erreurStockage.message);
      return NextResponse.json({ erreur: "stockage", effacees }, { status: 500 });
    }

    const { data: retirees, error: erreurRetrait } = await supabase.rpc("retirer_photos_purgees", { ids: photos.map((p) => p.id) });
    if (erreurRetrait) {
      console.error("Purge : lignes non retirées :", erreurRetrait.code);
      return NextResponse.json({ erreur: "base", effacees }, { status: 500 });
    }
    effacees += retirees ?? 0;
    // Moins de photos qu'un tour complet, ou rien retiré (annonce republiée entre-temps) : fini
    if (photos.length < PURGE_PAR_TOUR || !retirees) break;
  }

  console.log(`Purge des photos : ${effacees} effacée${effacees > 1 ? "s" : ""}.`);
  return NextResponse.json({ effacees });
}
