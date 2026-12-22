import type { ChallengeAttempt, QuestionRef } from "@/core/types/activity";
import { randomSeed } from "@/lib/rng";
import { GENERATORS_3E, generateExercise, replayExercise, shuffle } from "./registry";
import type { GeneratedExercise } from "./types";

export type HistoryEntry = QuestionRef & Pick<ChallengeAttempt, "createdAt" | "status">;
export interface ChallengeQuestion {
  step: ChallengeAttempt["step"];
  exercise: GeneratedExercise;
}

// À thème égal, privilégier la même opération et la même consigne.
// Deux exercices du même générateur peuvent demander une somme ou un produit.
function template(q: GeneratedExercise) {
  return q.statementSpeech.replace(/\d+/g, "#");
}

export function buildChallenge(history: readonly HistoryEntry[]): ChallengeQuestion[] {
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  const first: ChallengeQuestion[] = [];
  const chronological = [...history].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const entry of chronological) {
    counts.set(entry.exoId, (counts.get(entry.exoId) ?? 0) + 1);
    const key = entry.exoId + "/" + entry.seed;
    if (seen.has(key) || first.length === 2) continue;
    seen.add(key);
    if (entry.status !== "fail" || !entry.seed) continue;
    const exercise = replayExercise(entry.exoId, entry.seed);
    if (exercise && !first.some((q) => q.exercise.statementSpeech === exercise.statementSpeech)) {
      first.push({ step: "replay", exercise });
    }
  }

  // Tirage aléatoire en cas d'égalité, puis priorité aux thèmes les moins vus.
  const pool = shuffle([...GENERATORS_3E])
    .filter((g) => !first.some((q) => q.exercise.exoId === g.exoId))
    .sort((a, b) => (counts.get(a.exoId) ?? 0) - (counts.get(b.exoId) ?? 0));
  const fresh = () => generateExercise(pool.shift()!);
  while (first.length < 2) first.push({ step: "practice", exercise: fresh() });

  const questions = [...first];
  for (const { exercise } of first) {
    // Une nouvelle graine peut redonner le même calcul, par exemple un carré.
    const seed = randomSeed();
    let variant: GeneratedExercise | undefined;
    for (let i = 0; i < 64; i++) {
      const candidate = replayExercise(exercise.exoId, seed + "-" + i)!;
      if (questions.some((q) => q.exercise.statementSpeech === candidate.statementSpeech)) continue;
      variant ??= candidate;
      if (template(candidate) === template(exercise)) {
        variant = candidate;
        break;
      }
    }
    questions.push({ step: "variant", exercise: variant ?? fresh() });
  }
  questions.push({ step: "discovery", exercise: fresh() }, { step: "discovery", exercise: fresh() });
  return questions;
}
