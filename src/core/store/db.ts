import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AppEvent } from "@/core/types/events";
import type { AnonymousProfile, AccessibilitySettings } from "@/core/types/profile";
import type { TeacherScan } from "@/core/types/teacher";
import type { ExamState, ChallengeAttempt } from "@/core/types/activity";

interface MathsVXSchema extends DBSchema {
  exams: { key: string; value: ExamState };
  rotations: { key: string; value: string[] };
  challenges: {
    key: string;
    value: ChallengeAttempt;
    indexes: { "by-student": string };
  };
  events: {
    key: string;
    value: AppEvent;
    indexes: { "by-createdAt": string };
  };
  profile: {
    key: string;
    value: AnonymousProfile;
  };
  settings: {
    key: string;
    value: AccessibilitySettings;
  };
  /** Mode professeur : instantanés d'élèves scannés par QR code, clé =
   *  "classe/pseudonyme" (un re-scan écrase par un instantané plus récent). */
  teacherScans: {
    key: string;
    value: TeacherScan;
  };
}

const DB_NAME = "mathsvx-db";
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<MathsVXSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<MathsVXSchema>> {
  dbPromise ??= openDB<MathsVXSchema>(DB_NAME, DB_VERSION, {
    blocked() {
      window.dispatchEvent(new Event("mathsvx:blocked"));
    },
    blocking() {
      void dbPromise?.then((db) => db.close());
      dbPromise = null;
    },
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const events = db.createObjectStore("events", { keyPath: "id" });
        // NB : les index IndexedDB ignorent silencieusement les clés `null`,
        // ce qui rendrait un index "by-syncedAt" piégeux pour retrouver les
        // événements en attente. On scanne `by-createdAt` et on filtre en
        // mémoire (voir eventLog.ts#getUnsyncedEvents) — trivial à l'échelle
        // d'un élève (quelques milliers d'événements max).
        events.createIndex("by-createdAt", "createdAt");

        db.createObjectStore("profile");
        db.createObjectStore("settings");
      }
      if (oldVersion < 2) {
        db.createObjectStore("teacherScans");
      }
      if (oldVersion < 3) {
        db.createObjectStore("exams");
        db.createObjectStore("rotations");
        db.createObjectStore("challenges", { keyPath: "id" })
          .createIndex("by-student", "studentId");
      }
    },
  });
  return dbPromise;
}

/**
 * iOS/Safari purge agressivement le stockage "best-effort" (IndexedDB
 * compris) : 7 jours sans visite en onglet Safari, ou pression disque.
 * `navigator.storage.persist()` sort le log d'événements de la classe de
 * cette politique d'éviction. Appelé explicitement à la fin de
 * l'onboarding (premier lancement) : les navigateurs refusent souvent la
 * persistance sans signal d'engagement utilisateur préalable. Best-effort
 * assumé — un refus n'est pas une erreur.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
