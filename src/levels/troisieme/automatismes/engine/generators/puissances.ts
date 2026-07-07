import { parseNumericInput } from "@/components/NumericInput";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Typologie n°4 DNB 2026 — Puissances de 10 (exposants négatifs compris).
 * (Question flash type : "10³ × 10⁻⁵ = 10ⁿ, que vaut n ?" — teste les
 * règles a^m × a^n, a^m / a^n et (a^m)^n sans calculatrice.)
 */
export const puissances: ExerciseGenerator = {
  exoId: "3e.puissances",
  title: "Puissances de 10",
  skill: "Manipuler les puissances de 10 à exposants relatifs",
  points: 0.5,
  // Jamais tombé tel quel dans les sujets réels 2026 : prérequis de la
  // notation scientifique, maintenu en entraînement libre uniquement.
  examEligible: false,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["product", "quotient", "power"] as const);

    let a: number, b: number, expected: number;
    let opLatex: string, opSpeech: string;

    switch (variant) {
      case "product": {
        a = rng.nonZeroInt(6);
        b = rng.nonZeroInt(6);
        expected = a + b;
        opLatex = `10^{${a}} \\times 10^{${b}}`;
        opSpeech = `dix puissance ${a}, multiplié par dix puissance ${b}`;
        break;
      }
      case "quotient": {
        a = rng.nonZeroInt(6);
        b = rng.nonZeroInt(6);
        expected = a - b;
        opLatex = `\\dfrac{10^{${a}}}{10^{${b}}}`;
        opSpeech = `dix puissance ${a}, divisé par dix puissance ${b}`;
        break;
      }
      case "power": {
        a = rng.nonZeroInt(4);
        b = rng.nonZeroInt(3);
        expected = a * b;
        opLatex = `\\left(10^{${a}}\\right)^{${b}}`;
        opSpeech = `dix puissance ${a}, le tout puissance ${b}`;
        break;
      }
    }

    return {
      exoId: this.exoId,
      seed,
      instruction: "Compléter l'exposant :",
      statementLatex: `${opLatex} = 10^{n}`,
      statementSpeech: `${opSpeech}, égale dix puissance n. Que vaut n ?`,
      answerMode: "input",
      choices: [],
      fields: [{ key: "exponent", label: "Exposant n", kind: "relative", prefixLatex: "n =" }],
      expected: { exponent: String(expected) },
      solutionLatex: `${opLatex} = 10^{${expected}}`,
      check(answers) {
        const n = parseNumericInput(answers["exponent"] ?? "");
        return n !== null && Number.isInteger(n) && n === expected;
      },
    };
  },
};
