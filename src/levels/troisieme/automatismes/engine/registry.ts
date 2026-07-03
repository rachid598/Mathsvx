import { createRng, randomSeed } from "@/lib/rng";
import type { ExerciseGenerator, GeneratedExercise } from "./types";
import { ecritureScientifique } from "./generators/ecritureScientifique";
import { fractions } from "./generators/fractions";
import { pourcentages } from "./generators/pourcentages";
import { puissances } from "./generators/puissances";
import { equations } from "./generators/equations";

/**
 * Les 5 typologies les plus récurrentes des automatismes DNB session 2026
 * (sujets 0 A & B + liste indicative Éduscol + annales Métropole / Centres
 * étrangers / Amérique du Nord). L'épreuve : 20 min, 6 points, sans
 * calculatrice — d'où des générateurs calibrés "calcul mental".
 */
export const GENERATORS_3E: readonly ExerciseGenerator[] = [
  ecritureScientifique,
  fractions,
  pourcentages,
  puissances,
  equations,
];

/** Tire un exercice frais d'un générateur donné (seed aléatoire). */
export function generateExercise(generator: ExerciseGenerator): GeneratedExercise {
  const seed = randomSeed();
  return generator.generate(createRng(`${generator.exoId}:${seed}`), seed);
}

/** Re-génère l'exercice exact vu par un élève, depuis son log d'événements. */
export function replayExercise(exoId: string, seed: string): GeneratedExercise | null {
  const generator = GENERATORS_3E.find((g) => g.exoId === exoId);
  if (!generator) return null;
  return generator.generate(createRng(`${exoId}:${seed}`), seed);
}

/** Session mélangée : alterne les typologies comme dans l'épreuve réelle. */
export function buildSession(length: number): GeneratedExercise[] {
  const out: GeneratedExercise[] = [];
  for (let i = 0; i < length; i++) {
    const generator = GENERATORS_3E[i % GENERATORS_3E.length]!;
    out.push(generateExercise(generator));
  }
  // Fisher-Yates — l'ordre des typologies varie d'une session à l'autre.
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
