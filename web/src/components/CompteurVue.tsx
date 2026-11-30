"use client";

import { useEffect } from "react";
import { noterVue } from "@/app/vues-actions";
import { vueACompter, type DerniereVue } from "@/lib/vues";

/** Dernière vue envoyée par cet onglet (remis à zéro à chaque rechargement de la page). */
let derniere: DerniereVue = null;

/**
 * Compte une vue de l'annonce quand sa page s'affiche dans le navigateur (SPEC.md, section 4 nonies).
 * N'affiche rien. Les robots qui n'exécutent pas JavaScript ne sont pas comptés.
 */
export function CompteurVue({ annonceId }: { annonceId: string }) {
  useEffect(() => {
    const maintenant = Date.now();
    if (!vueACompter(annonceId, maintenant, derniere)) return;
    derniere = { id: annonceId, a: maintenant };
    noterVue(annonceId).catch(() => {});
  }, [annonceId]);
  return null;
}
