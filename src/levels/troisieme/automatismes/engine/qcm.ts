import type { Rng } from "@/lib/rng";

export interface QcmLayout {
  /** Les 4 propositions, mélangées de façon déterministe (seedée). */
  choices: string[];
  /** Index de la bonne réponse dans `choices`. */
  correctIndex: number;
  /** expected/check prêts à brancher sur GeneratedExercise. */
  expected: Record<string, string>;
  check: (answers: Record<string, string>) => boolean;
}

/**
 * Assemble un QCM à 4 choix : place la bonne réponse à une position
 * déterministe (même seed → même ordre, pour l'audit/replay) parmi des
 * distracteurs. Déduplique par prudence — un générateur ne doit JAMAIS
 * produire deux propositions identiques, sinon la question est ambiguë.
 */
export function makeQcm(rng: Rng, correct: string, distractors: string[]): QcmLayout {
  const unique = [...new Set([correct, ...distractors])];
  if (unique.length < 4) {
    throw new Error(`QCM: distracteurs en collision (${unique.length}/4 propositions uniques)`);
  }
  const pool = unique.slice(0, 4);

  // Fisher-Yates seedé.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  const correctIndex = pool.indexOf(correct);

  return {
    choices: pool,
    correctIndex,
    expected: { choice: String(correctIndex) },
    check: (answers) => answers["choice"] === String(correctIndex),
  };
}
