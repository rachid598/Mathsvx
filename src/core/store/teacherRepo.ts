import { getDb } from "@/core/store/db";
import { scanKey, type StudentSnapshot, type TeacherScan } from "@/core/types/teacher";

/**
 * Stockage local du mode professeur — même philosophie local-first que le
 * côté élève : tout vit sur l'appareil du prof, chaque prof gère ses
 * classes. Un re-scan du même élève (même classe/pseudo) remplace
 * l'instantané : les stats étant cumulatives côté élève, le plus récent
 * contient toujours l'historique complet — l'upsert est donc idempotent.
 */
export async function upsertScan(snapshot: StudentSnapshot): Promise<TeacherScan> {
  const db = await getDb();
  const scan: TeacherScan = { ...snapshot, scannedAt: new Date().toISOString() };
  await db.put("teacherScans", scan, scanKey(snapshot));
  return scan;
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
