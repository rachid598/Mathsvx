import type { AggregatedStats } from "@/core/types/events";
import type { AnonymousProfile } from "@/core/types/profile";
import { normalizeClassCode } from "@/core/onboarding/deepLink";

/**
 * Suivi professeur SANS serveur, par QR code.
 *
 * L'élève affiche un QR contenant un instantané de ses stats agrégées
 * (dérivées du log d'événements par le reducer local) ; le professeur le
 * scanne avec le mode prof de la même PWA. Chaque prof gère ses classes
 * sur son propre appareil — zéro infrastructure, zéro donnée qui transite,
 * et le scan est idempotent par nature : re-scanner un élève remplace
 * simplement son instantané (clé = classe/pseudonyme) par un plus récent.
 *
 * RGPD : le payload ne contient QUE le pseudonyme anonyme, le code classe
 * et des compteurs d'exercices. Aucune DCP, conformément au cadrage.
 */

export interface StudentSnapshot {
  /** Version du format (magic "MVX1:"). */
  pseudonym: string;
  classCode: string | null;
  /** Date de génération du QR (ISO 8601) — pas celle du scan. */
  capturedAt: string;
  /** Par exoId complet : [tentatives, réussites]. */
  stats: Record<string, readonly [number, number]>;
}

/** Instantané tel que stocké sur l'appareil du professeur. */
export interface TeacherScan extends StudentSnapshot {
  /** Date du scan sur l'appareil prof (ISO 8601). */
  scannedAt: string;
}

const MAGIC = "MVX1:";
/** Un pseudonyme généré vaut "Adjective_Animal_42" — on reste permissif
 *  mais borné pour rejeter les QR étrangers ou corrompus. */
const PSEUDONYM_PATTERN = /^[A-Za-z0-9_-]{3,40}$/;

export function encodeSnapshot(
  profile: Pick<AnonymousProfile, "pseudonym" | "classCode">,
  stats: AggregatedStats,
  capturedAt = new Date().toISOString(),
): string {
  const s: Record<string, [number, number]> = {};
  for (const [exoId, bucket] of Object.entries(stats.byExoId)) {
    s[exoId] = [bucket.attempts, bucket.success];
  }
  return (
    MAGIC +
    JSON.stringify({
      p: profile.pseudonym,
      c: profile.classCode,
      t: capturedAt,
      s,
    })
  );
}

/** Décode un texte de QR scanné. Retourne null pour tout QR étranger,
 *  corrompu ou malveillant — le scanner ne doit jamais lever. */
export function decodeSnapshot(text: string): StudentSnapshot | null {
  if (!text.startsWith(MAGIC)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(MAGIC.length));
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null) return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj["p"] !== "string" || !PSEUDONYM_PATTERN.test(obj["p"])) return null;
  if (typeof obj["t"] !== "string" || Number.isNaN(Date.parse(obj["t"]))) return null;

  let classCode: string | null = null;
  if (obj["c"] !== null && obj["c"] !== undefined) {
    if (typeof obj["c"] !== "string") return null;
    classCode = normalizeClassCode(obj["c"]);
    if (classCode === null) return null;
  }

  const stats: Record<string, readonly [number, number]> = {};
  if (typeof obj["s"] !== "object" || obj["s"] === null) return null;
  for (const [exoId, pair] of Object.entries(obj["s"] as Record<string, unknown>)) {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !Number.isInteger(pair[0]) ||
      !Number.isInteger(pair[1]) ||
      (pair[0] as number) < 0 ||
      (pair[1] as number) < 0 ||
      (pair[1] as number) > (pair[0] as number)
    ) {
      return null;
    }
    stats[exoId] = [pair[0] as number, pair[1] as number];
  }

  return { pseudonym: obj["p"], classCode, capturedAt: obj["t"], stats };
}

/** Clé d'upsert sur l'appareil prof : un élève = une ligne par classe. */
export function scanKey(snapshot: StudentSnapshot): string {
  return `${snapshot.classCode ?? "SANS-CLASSE"}/${snapshot.pseudonym}`;
}

export function snapshotTotals(snapshot: StudentSnapshot): {
  attempts: number;
  success: number;
} {
  let attempts = 0;
  let success = 0;
  for (const [a, s] of Object.values(snapshot.stats)) {
    attempts += a;
    success += s;
  }
  return { attempts, success };
}
