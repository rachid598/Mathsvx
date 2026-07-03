import type { PluginOptions } from "@serwist/vite";

/**
 * Configuration Serwist (build-time) — consommée par vite.config.ts.
 *
 * Rôle : générer la liste de précache injectée dans `src/sw.ts` au point
 * `self.__SW_MANIFEST`. La logique d'exécution du service worker (stratégies
 * de cache, file d'attente Background Sync) vit dans `src/sw.ts`.
 *
 * Points critiques pour la contrainte "classe de 30 élèves, Wi-Fi saturé" :
 *
 * - `globPatterns` inclut woff2/woff/ttf : les polices KaTeX (importées via
 *   `katex/dist/katex.min.css`, hachées par Vite dans dist/assets) sont donc
 *   précachées dès l'installation du SW. Les formules restent parfaitement
 *   rendues en mode avion, sans aucun aller-retour réseau.
 *
 * - `maximumFileSizeToCacheInBytes` relevé à 4 Mo : le CSS KaTeX + ses
 *   polices dépassent la limite Workbox par défaut (2 Mo) une fois
 *   additionnés ; on ne veut JAMAIS qu'un asset mathématique soit exclu
 *   silencieusement du précache.
 */
export const serwistOptions: PluginOptions = {
  swSrc: "src/sw.ts",
  swDest: "sw.js",
  globDirectory: "dist",
  globPatterns: [
    "**/*.{js,css,html,ico,svg,png,webp,woff,woff2,ttf,webmanifest,json}",
  ],
  injectionPoint: "self.__SW_MANIFEST",
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
  rollupFormat: "iife",
};
