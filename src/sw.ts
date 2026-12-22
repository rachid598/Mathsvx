/// <reference lib="webworker" />
import {
  BackgroundSyncPlugin,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope & WorkerGlobalScope;

import { SYNC_ENDPOINT, SYNC_QUEUE_NAME } from "./core/sync/constants";

const base = new URL(self.registration.scope);
const serwist = new Serwist({
  // Manifeste injecté au build par @serwist/vite (cf. serwist.config.ts) :
  // app shell, chunks JS par niveau, CSS, et surtout les polices KaTeX.
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    // Ignore les query params type ?classe=3EME2-2026 ou ?source=pwa pour
    // matcher le précache de l'app shell.
    ignoreURLParametersMatching: [/.*/],
  },
  // PAS de skipWaiting automatique : un SW qui s'active au milieu d'une
  // épreuve blanche remplacerait les chunks sous les pieds de l'élève. La
  // nouvelle version attend ; l'app affiche une bannière « Mettre à jour »
  // et ne déclenche l'activation (message SKIP_WAITING ci-dessous) que sur
  // action de l'utilisateur, à un moment calme.
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      // Étage 2 du moteur de sync (cf. core/sync/syncEngine.ts) :
      // NetworkOnly + BackgroundSyncPlugin = jamais de cache sur les
      // écritures, mise en file automatique sur échec réseau.
      matcher: ({ url, request, sameOrigin }) =>
        Boolean(SYNC_ENDPOINT) && sameOrigin && request.method === "POST" && url.pathname === SYNC_ENDPOINT,
      method: "POST",
      handler: new NetworkOnly({
        plugins: SYNC_ENDPOINT
          ? [new BackgroundSyncPlugin(SYNC_QUEUE_NAME, { maxRetentionTime: 7 * 24 * 60 })]
          : [],
      }),
    },
    {
      // Navigations SPA : réseau d'abord (fraîcheur des déploiements) avec
      // timeout court, repli immédiat sur l'app shell précachée. Sur un
      // Wi-Fi saturé qui "pend", l'élève n'attend jamais plus de 3 s.
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: "mathsvx-pages-" + base.pathname,
        networkTimeoutSeconds: 3,
      }),
    },
    {
      // Assets hachés par Vite (JS des niveaux, CSS, polices KaTeX). Déjà
      // précachés ; CacheFirst couvre le cas d'un chunk de niveau demandé
      // avant la fin du précache initial.
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith(base.pathname + "assets/"),
      handler: new CacheFirst({
        cacheName: "mathsvx-assets-" + base.pathname,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 200,
            maxAgeSeconds: 60 * 60 * 24 * 365,
          }),
        ],
      }),
    },
  ],
  fallbacks: {
    entries: [
      {
        // Route jamais visitée + hors-ligne (NetworkFirst sans entrée de
        // cache) → on sert l'app shell précachée, le routeur client prend
        // le relais. Le mode avion ne peut pas produire d'écran blanc.
        url: new URL("index.html", base).href,
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

// Activation à la demande : envoyé par l'app quand l'utilisateur accepte la
// mise à jour (voir src/state/useUpdateStore.ts).
self.addEventListener("message", (event) => {
  if ((event.data as { type?: string } | null)?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

serwist.addEventListeners();
