import { createRng, randomSeed } from "@/lib/rng";
import type { ExerciseGenerator, GeneratedExercise } from "./types";
import { ecritureScientifique } from "./generators/ecritureScientifique";
import { fractions } from "./generators/fractions";
import { pourcentages } from "./generators/pourcentages";
import { puissances } from "./generators/puissances";
import { equations } from "./generators/equations";
import { statistiques } from "./generators/statistiques";
import { probabilites } from "./generators/probabilites";
import { trigonometrie } from "./generators/trigonometrie";
import { grandeurs } from "./generators/grandeurs";
import { perimetresAiresVolumes } from "./generators/perimetresAiresVolumes";
import { calculLitteral } from "./generators/calculLitteral";
import { arithmetique } from "./generators/arithmetique";
import { conversions } from "./generators/conversions";
import { relatifs } from "./generators/relatifs";
import { carres } from "./generators/carres";
import { expressions } from "./generators/expressions";
import { fractionsDecimaux } from "./generators/fractionsDecimaux";

/**
 * Typologies calibrées sur le corpus exhaustif des sujets 2026 (7 sujets,
 * 63 questions — cf. docs/recherche-automatismes-dnb-2026.md). L'épreuve
 * réelle : 9 questions, 6 points, 20 min, sans calculatrice, panachage
 * réponse libre / QCM.
 */
export const GENERATORS_3E: readonly ExerciseGenerator[] = [
  statistiques,
  probabilites,
  pourcentages,
  ecritureScientifique,
  trigonometrie,
  grandeurs,
  perimetresAiresVolumes,
  fractions,
  fractionsDecimaux,
  relatifs,
  carres,
  equations,
  expressions,
  calculLitteral,
  arithmetique,
  conversions,
  puissances, // entraînement libre uniquement (examEligible: false)
];

/** Vivier « questions à 0,5 point » de l'épreuve blanche. */
const EXAM_POOL_HALF = GENERATORS_3E.filter((g) => g.examEligible && g.points === 0.5);
/** Vivier « questions à 1 point » de l'épreuve blanche. */
const EXAM_POOL_FULL = GENERATORS_3E.filter((g) => g.examEligible && g.points === 1);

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

export function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

// Les thèmes absents de la dernière série complète passent en premier.
// Deux séries successives de dix couvrent donc les dix-sept thèmes.
export function buildSession(length: number, previous: readonly string[] = []): GeneratedExercise[] {
  const recent = new Set(previous);
  const topics = [...GENERATORS_3E];
  const order = [
    ...shuffle(topics.filter((g) => !recent.has(g.exoId))),
    ...shuffle(topics.filter((g) => recent.has(g.exoId))),
  ];
  return shuffle(Array.from({ length }, (_, i) => generateExercise(order[i % order.length]!)));
}

export interface ExamQuestion {
  exercise: GeneratedExercise;
  /** Barème de la question (l'épreuve réelle panache 0,5 et 1 point). */
  points: 0.5 | 1;
}

export const EXAM_LENGTH = 9;
export const EXAM_TOTAL_POINTS = 6;
export const EXAM_DURATION_MS = 20 * 60 * 1000;

/**
 * Épreuve blanche au format exact du DNB : 9 questions / 6 points =
 * 6 questions à 0,5 pt + 3 questions à 1 pt, chacune tirée dans une
 * typologie différente de son vivier. Ordre mélangé comme dans les
 * sujets réels.
 */
export function buildExamSession(): ExamQuestion[] {
  const half = shuffle([...EXAM_POOL_HALF])
    .slice(0, 6)
    .map((g) => ({ exercise: generateExercise(g), points: g.points }));
  const full = shuffle([...EXAM_POOL_FULL])
    .slice(0, 3)
    .map((g) => ({ exercise: generateExercise(g), points: g.points }));
  return shuffle([...half, ...full]);
}
