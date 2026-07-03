import { getUnsyncedEvents, markEventsSynced } from "@/core/store/eventLog";
import { SYNC_ENDPOINT } from "@/core/sync/constants";
import type { SyncBatchPayload } from "@/core/types/events";

/**
 * Moteur de synchronisation "outbox" — côté fenêtre.
 *
 * Architecture à deux étages :
 *
 *  1. (ici) L'app tente un POST du batch d'événements non synchronisés dès
 *     qu'une opportunité se présente : retour du réseau (`online`), retour
 *     au premier plan (`visibilitychange`), ou après chaque exercice.
 *     Sur un 200, elle tamponne `syncedAt` localement.
 *
 *  2. (src/sw.ts) Si le POST échoue — Wi-Fi de la classe saturé, mode
 *     avion — le service worker capture la requête dans une file
 *     BackgroundSyncQueue persistée en IndexedDB et la rejoue quand le
 *     navigateur signale le retour du réseau, MÊME SI L'ONGLET EST FERMÉ.
 *
 * L'idempotence par `event.id` rend le recouvrement des deux étages
 * inoffensif : si le SW rejoue un batch que la fenêtre a déjà envoyé (ou
 * inversement), le serveur dédoublonne et l'état reste identique.
 * `syncedAt` restant localement à null après un envoi SW-only est assumé :
 * le prochain passage de trySyncNow() ré-enverra ces événements, et le
 * serveur les ignorera. Aucune donnée ne peut être perdue ni comptée deux fois.
 */
export async function trySyncNow(): Promise<void> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const pending = await getUnsyncedEvents();
  if (pending.length === 0) return;

  const payload: SyncBatchPayload = { events: pending };

  try {
    const res = await fetch(SYNC_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      // Pas de cookies, pas d'identifiants : le payload est déjà pseudonyme.
      credentials: "omit",
    });

    // 202 = le SW a mis la requête en file Background Sync (offline détecté
    // au niveau fetch). On ne tamponne pas : le serveur n'a rien acquitté.
    if (res.status === 200) {
      await markEventsSynced(
        pending.map((e) => e.id),
        new Date().toISOString(),
      );
    }
  } catch {
    // Réseau coupé net avant même l'interception SW : silencieux, on
    // retentera au prochain signal. L'app reste 100% fonctionnelle.
  }
}

let started = false;

/** Branche les déclencheurs opportunistes de sync. Appelé une fois au boot. */
export function startSyncEngine(): void {
  if (started || typeof window === "undefined") return;
  started = true;

  window.addEventListener("online", () => void trySyncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void trySyncNow();
  });

  // Tentative initiale (récupère les événements de la session précédente).
  void trySyncNow();
}
