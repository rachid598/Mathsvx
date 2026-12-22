import { getDb } from "@/core/store/db";
import { scanKey, type StudentSnapshot, type TeacherScan } from "@/core/types/teacher";

export type ScanDecision = "saved" | "older" | "duplicate" | "conflict";

export function compareScan(current: TeacherScan | undefined, incoming: StudentSnapshot): ScanDecision {
  if (!current) return "saved";
  const delta = Date.parse(incoming.capturedAt) - Date.parse(current.capturedAt);
  if (delta !== 0) return delta > 0 ? "saved" : "older";
  const entries = Object.entries(incoming.stats);
  const same = entries.length === Object.keys(current.stats).length &&
    entries.every(([key, pair]) =>
      pair[0] === current.stats[key]?.[0] && pair[1] === current.stats[key]?.[1]);
  return same ? "duplicate" : "conflict";
}

// On relit dans la transaction, même après confirmation d'un conflit.
export async function upsertScan(snapshot: StudentSnapshot, replaceConflict = false) {
  const db = await getDb();
  const tx = db.transaction("teacherScans", "readwrite");
  const key = scanKey(snapshot);
  const current = await tx.store.get(key);
  let decision = compareScan(current, snapshot);
  if (decision === "conflict" && replaceConflict) decision = "saved";
  if (decision === "saved") {
    await tx.store.put({ ...snapshot, scannedAt: new Date().toISOString() }, key);
  }
  await tx.done;
  return { decision, current };
}

export async function getAllScans(): Promise<TeacherScan[]> {
  const db = await getDb();
  return db.getAll("teacherScans");
}

/** Codes classe présents sur l'appareil, triés. */
export async function listClasses(): Promise<string[]> {
  const scans = await getAllScans();
  const classes = new Set(scans.map((s) => s.classCode ?? "SANS-CLASSE"));
  return [...classes].sort();
}

export async function getScansForClass(classCode: string): Promise<TeacherScan[]> {
  const scans = await getAllScans();
  return scans
    .filter((s) => (s.classCode ?? "SANS-CLASSE") === classCode)
    .sort((a, b) => a.pseudonym.localeCompare(b.pseudonym));
}

export async function deleteScan(key: string): Promise<void> {
  const db = await getDb();
  await db.delete("teacherScans", key);
}
