import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
// Photos et visuels de pub : stockage Supabase (seule origine extérieure du site)
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";

/**
 * Politique de sécurité du contenu : le navigateur ne charge que ce qui vient de Hoko (scripts,
 * styles, polices) et les images du stockage Supabase. Deuxième barrière si un texte piégé
 * passait un jour. « unsafe-inline » : Next.js écrit quelques petits scripts dans la page
 * (sinon il faudrait un nonce, qui empêche la mise en cache des pages). « unsafe-eval » en
 * développement seulement (rechargement à chaud).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabase}`.trim(),
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const entetesSecurite = [
  { key: "Content-Security-Policy", value: csp },
  // Hoko ne s'affiche pas dans le cadre d'un autre site (faux site qui l'encadre)
  { key: "X-Frame-Options", value: "DENY" },
  // Le navigateur ne devine pas le type d'un fichier (une « photo » reste une image)
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Un site visité depuis Hoko ne voit que hoko…, pas l'adresse exacte de la page
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Ni caméra, ni micro, ni position
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Toujours en https pendant deux ans (ignoré en http local)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: entetesSecurite }];
  },
  // La démo client tourne à côté du vrai site, avec son propre dossier (voir .env.demo et `npm run dev:demo`)
  distDir: process.env.HOKO_DIST_DIR || ".next",
  // En développement seulement : ouvrir le site depuis un téléphone du même réseau Wi-Fi
  // (adresse locale du PC, par exemple http://192.168.1.20:3000)
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Une photo (4 Mo au plus) par envoi, plus l'enveloppe du formulaire. Vercel refuse
      // de toute façon les requêtes de plus de 4,5 Mo.
      bodySizeLimit: "4.4mb",
    },
  },
};

export default nextConfig;
