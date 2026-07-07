import { makeQcm } from "../qcm";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);

/**
 * Arithmétique — Amérique du Nord 2026 (« un diviseur de 387 ») et Asie
 * 2026 (« 2025 ou 2026 : divisible par 9 ? ») : critères de divisibilité
 * par 2, 3, 5, 9 et recherche de diviseurs. Tout en QCM, comme aux épreuves.
 */
export const arithmetique: ExerciseGenerator = {
  exoId: "3e.arithmetique",
  title: "Divisibilité et diviseurs",
  skill: "Appliquer les critères de divisibilité, trouver un diviseur",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["critere", "diviseur"] as const);

    if (variant === "critere") {
      const divisor = rng.pick([3, 9] as const);
      // Construit un multiple à 4 chiffres, puis 3 non-multiples voisins.
      const correct = divisor * rng.int(120, 1100);
      const distractors: number[] = [];
      let candidate = correct + 1;
      while (distractors.length < 3) {
        if (candidate % divisor !== 0) distractors.push(candidate);
        candidate += rng.int(1, 3);
      }
      const qcm = makeQcm(rng, String(correct), distractors.map(String));
      return {
        exoId: this.exoId,
        seed,
        instruction: `Lequel de ces nombres est divisible par ${divisor} ?`,
        statementLatex: "",
        statementSpeech: `Lequel de ces nombres est divisible par ${divisor} ? ${qcm.choices.join(", ou ")}.`,
        answerMode: "qcm",
        fields: [],
        choices: qcm.choices,
        expected: qcm.expected,
        solutionLatex: `${correct} \\rightarrow ${String(correct).split("").join("+")} = ${digitSum(correct)},\\ \\text{multiple de}\\ ${divisor}`,
        check: qcm.check,
      };
    }

    // « Donner un diviseur de N autre que 1 et lui-même » (AmNord : 387).
    // N = p × q avec p petit facteur identifiable par critère.
    const p = rng.pick([3, 7, 9, 11, 13]);
    const q = rng.int(13, 47);
    const n = p * q;
    // Distracteurs : non-diviseurs vérifiés.
    const distractors: number[] = [];
    let candidate = p + 1;
    while (distractors.length < 3) {
      if (n % candidate !== 0) distractors.push(candidate);
      candidate += 1;
    }
    const qcm = makeQcm(rng, String(p), distractors.map(String));
    return {
      exoId: this.exoId,
      seed,
      instruction: `Lequel de ces nombres est un diviseur de ${n} ?`,
      statementLatex: "",
      statementSpeech: `Lequel de ces nombres est un diviseur de ${n} ? ${qcm.choices.join(", ou ")}.`,
      answerMode: "qcm",
      fields: [],
      choices: qcm.choices,
      expected: qcm.expected,
      solutionLatex: `${n} = ${p} \\times ${q}`,
      check: qcm.check,
    };
  },
};
