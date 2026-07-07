import { create } from "zustand";

interface UpdateState {
  /** Service worker installé et en attente d'activation, ou null. */
  waitingWorker: ServiceWorker | null;
  setWaitingWorker: (worker: ServiceWorker) => void;
  /** Active la nouvelle version puis recharge la page (une seule fois). */
  applyUpdate: () => void;
}

/**
 * Flux de mise à jour PWA contrôlé. Le SW est buildé avec
 * `skipWaiting: false` : la nouvelle version reste en attente jusqu'à ce
 * que l'utilisateur clique « Mettre à jour » — jamais de swap d'assets au
 * milieu d'une épreuve. Le rechargement n'a lieu qu'au `controllerchange`,
 * avec un verrou anti-boucle.
 */
export const useUpdateStore = create<UpdateState>((set, get) => ({
  waitingWorker: null,

  setWaitingWorker: (worker) => set({ waitingWorker: worker }),

  applyUpdate: () => {
    const { waitingWorker } = get();
    if (!waitingWorker) return;

    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });

    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    set({ waitingWorker: null });
  },
}));

/** Branche la détection de nouvelle version sur l'enregistrement du SW. */
export function watchForUpdates(registration: ServiceWorkerRegistration): void {
  // Une version peut déjà attendre (onglet resté ouvert plusieurs jours).
  if (registration.waiting) {
    useUpdateStore.getState().setWaitingWorker(registration.waiting);
  }

  registration.addEventListener("updatefound", () => {
    const installing = registration.installing;
    if (!installing) return;
    installing.addEventListener("statechange", () => {
      // "installed" + un controller actif = mise à jour (pas 1ère install).
      if (installing.state === "installed" && navigator.serviceWorker.controller) {
        useUpdateStore.getState().setWaitingWorker(installing);
      }
    });
  });
}
