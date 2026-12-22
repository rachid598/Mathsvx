import { getDb } from "@/core/store/db";
import {
  createEmptyStats,
  type AggregatedStats,
  type AppEvent,
} from "@/core/types/events";

/**
 * Ajoute un événement immuable au log. `db.add` (et non `put`) : une
 * collision d'id lève une erreur au lieu d'écraser — l'append-only est
 * garanti au niveau du moteur de stockage, pas seulement par convention.
 */
export async function appendEvent(event: AppEvent, completedTopics?: string[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(["events", "rotations"], "readwrite");
  await tx.objectStore("events").add(event);
  if (completedTopics) {
    await tx.objectStore("rotations").put(completedTopics, event.studentId);
  }
  await tx.done;
}

/**
 * Unique mutation autorisée sur un événement existant : tamponner
 * `syncedAt` après acquittement serveur. Le payload métier reste intact.
 */
export async function markEventsSynced(ids: string[], syncedAt: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("events", "readwrite");
  await Promise.all(
    ids.map(async (id) => {
      const existing = await tx.store.get(id);
      if (existing && existing.syncedAt === null) {
        await tx.store.put({ ...existing, syncedAt });
      }
    }),
  );
  await tx.done;
}

export async function getAllEvents(): Promise<AppEvent[]> {
  const db = await getDb();
  return db.getAllFromIndex("events", "by-createdAt");
}

export async function getUnsyncedEvents(): Promise<AppEvent[]> {
  const all = await getAllEvents();
  return all.filter((e) => e.syncedAt === null);
}

/**
 * Reducer PUR sur le log append-only. Le backend exécute exactement la
 * même réduction sur les événements reçus : le "score" affiché à l'élève
 * et le tableau de bord de classe du professeur sont dérivés de la même
 * fonction et ne peuvent pas diverger. Rejouer un événement déjà réduit
 * est structurellement impossible ici (les ids sont uniques dans le store),
 * et côté serveur le dédoublonnage se fait sur `event.id`.
 */
export function reduceStats(events: readonly AppEvent[]): AggregatedStats {
  const stats = createEmptyStats();
  for (const event of events) {
    const bucket = stats.byExoId[event.exoId] ?? { attempts: 0, success: 0 };
    bucket.attempts += 1;
    stats.totalAttempts += 1;
    if (event.status === "success") {
      bucket.success += 1;
      stats.totalSuccess += 1;
    }
    stats.byExoId[event.exoId] = bucket;
  }
  return stats;
}

export function forStudent(events: readonly AppEvent[], studentId: string, classCode?: string | null) {
  return events.filter((event) => event.studentId === studentId &&
    (classCode === undefined || (event.classCode ?? null) === classCode));
}

export async function getAggregatedStats(studentId: string, classCode?: string | null): Promise<AggregatedStats> {
  return reduceStats(forStudent(await getAllEvents(), studentId, classCode));
}
