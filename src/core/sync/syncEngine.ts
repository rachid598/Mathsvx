import { getUnsyncedEvents, markEventsSynced } from "@/core/store/eventLog";
import { SYNC_ENDPOINT } from "@/core/sync/constants";
import type { SyncBatchPayload } from "@/core/types/events";

export function acknowledgedIds(payload: unknown, sent: readonly string[]): string[] {
  if (!payload || typeof payload !== "object" || !("acceptedIds" in payload)) return [];
  const ids = payload.acceptedIds;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) return [];
  const accepted = new Set(ids);
  return sent.filter((id) => accepted.has(id));
}

// Un code HTTP ne suffit pas. Seuls les identifiants explicitement
// acquittés dans le lot en cours sortent de la liste des envois à faire.
export async function trySyncNow(): Promise<void> {
  if (!SYNC_ENDPOINT || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  try {
    const pending = await getUnsyncedEvents();
    for (let i = 0; i < pending.length; i += 100) {
      const events = pending.slice(i, i + 100);
      const payload: SyncBatchPayload = { events };
      const res = await fetch(SYNC_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "omit",
        redirect: "error",
      });
      if (res.status !== 200 || res.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return;
      const ids = acknowledgedIds(await res.json(), events.map((e) => e.id));
      if (ids.length) await markEventsSynced(ids, new Date().toISOString());
    }
  } catch {
    // Réseau coupé ou réponse illisible. Le journal reste disponible.
  }
}

let started = false;

/** Branche les déclencheurs opportunistes de sync. Appelé une fois au boot. */
export function startSyncEngine(): void {
  if (!SYNC_ENDPOINT || started || typeof window === "undefined") return;
  started = true;

  window.addEventListener("online", () => void trySyncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void trySyncNow();
  });

  // Tentative initiale (récupère les événements de la session précédente).
  void trySyncNow();
}
