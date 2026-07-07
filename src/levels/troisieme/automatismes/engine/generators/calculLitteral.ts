import { makeQcm } from "../qcm";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Calcul littéral — 3 sujets sur 5 en 2026 : développer k(ax + b)
 * (Polynésie), développer (ax − b)(ax + b) (Asie), factoriser ax + a
 * (Centres étrangers).
 *
 * Tout en QCM : on ne fait pas saisir un polynôme sur un pavé numérique.
 * Les distracteurs encodent les erreurs types (oubli de distribuer sur le
 * second terme, erreur de signe, carré oublié).
 */
export const calculLitteral: ExerciseGenerator = {
  exoId: "3e.calcul-litteral",
  title: "Calcul littéral",
  skill: "Développer et factoriser une expression simple",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["developper", "identite", "factoriser"] as const);

    if (variant === "developper") {
      // k(ax + b) ou k(ax − b), k ∈ [2..6].
      const k = rng.int(2, 6);
      let a = rng.int(2, 5);
      // k = a = 2 rendrait le distracteur « (k+a)x » identique à la bonne
      // réponse (2+2 = 2×2) : on décale.
      if (k === 2 && a === 2) a = 3;
      const b = rng.int(1, 9);
      const minus = rng.bool();
      const sign = minus ? "-" : "+";
      const exprLatex = `${k}(${a}x ${sign} ${b})`;
      const correct = `${k * a}x ${sign} ${k * b}`;
      const qcm = makeQcm(rng, correct, [
        `${k * a}x ${sign} ${b}`, // oubli de distribuer sur b
        `${k * a}x ${minus ? "+" : "-"} ${k * b}`, // erreur de signe
        `${k + a}x ${sign} ${k * b}`, // addition au lieu du produit
      ]);
      return buildQcmExercise(this.exoId, seed, {
        instruction: "Développer :",
        statementLatex: exprLatex,
        statementSpeech: `Développer ${k}, facteur de, ${a} x ${minus ? "moins" : "plus"} ${b}.`,
        solutionLatex: `${exprLatex} = ${correct}`,
        qcm,
      });
    }

    if (variant === "identite") {
      // (ax − b)(ax + b) = a²x² − b² (Asie 2026 : (4x−3)(4x+3)).
      // b ≥ 2 : avec b = 1, le distracteur « carré oublié » serait
      // identique à la bonne réponse (1² = 1).
      const a = rng.int(2, 5);
      const b = rng.int(2, 5);
      const exprLatex = `(${a}x - ${b})(${a}x + ${b})`;
      const correct = `${a * a}x^2 - ${b * b}`;
      const qcm = makeQcm(rng, correct, [
        `${a * a}x^2 + ${b * b}`, // erreur de signe
        `${a * a}x^2 - ${b}`, // carré oublié sur b
        `${a}x^2 - ${b * b}`, // carré oublié sur a
      ]);
      return buildQcmExercise(this.exoId, seed, {
        instruction: "Développer :",
        statementLatex: exprLatex,
        statementSpeech: `Développer, ${a} x moins ${b}, facteur de, ${a} x plus ${b}.`,
        solutionLatex: `${exprLatex} = ${correct}`,
        qcm,
      });
    }

    // factoriser ax + a = a(x + 1) (Centres étrangers 2026 : 5x + 5).
    const a = rng.int(2, 9);
    const exprLatex = `${a}x + ${a}`;
    const correct = `${a}(x + 1)`;
    const qcm = makeQcm(rng, correct, [
      `${a}(x + ${a})`,
      `x(${a} + 1)`,
      `${a}(${a}x + 1)`,
    ]);
    return buildQcmExercise(this.exoId, seed, {
      instruction: "Factoriser :",
      statementLatex: exprLatex,
      statementSpeech: `Factoriser ${a} x plus ${a}.`,
      solutionLatex: `${exprLatex} = ${correct}`,
      qcm,
    });
  },
};

function buildQcmExercise(
  exoId: string,
  seed: string,
  parts: {
    instruction: string;
    statementLatex: string;
    statementSpeech: string;
    solutionLatex: string;
    qcm: ReturnType<typeof makeQcm>;
  },
): GeneratedExercise {
  return {
    exoId,
    seed,
    instruction: parts.instruction,
    statementLatex: parts.statementLatex,
    statementSpeech: parts.statementSpeech,
    answerMode: "qcm",
    fields: [],
    choices: parts.qcm.choices,
    expected: parts.qcm.expected,
    solutionLatex: parts.solutionLatex,
    check: parts.qcm.check,
  };
}
