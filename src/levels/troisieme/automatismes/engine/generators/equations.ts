import { parseNumericInput } from "@/components/NumericInput";
import { nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Typologie n°5 DNB 2026 — Équations flash du premier degré.
 * (Question flash type : "résoudre 3x = -12", "x + 7 = 3",
 * "2x + 5 = 11" — solution entière relative, résolution mentale.)
 */
export const equations: ExerciseGenerator = {
  exoId: "3e.equations-flash",
  title: "Équations flash",
  skill: "Résoudre mentalement une équation du premier degré",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["add", "mul", "affine"] as const);

    // On part de la solution (entier relatif "propre") et on construit
    // l'équation autour — garantit une résolution 100% mentale.
    const solution = rng.nonZeroInt(9);

    let equationLatex: string;
    let equationSpeech: string;

    switch (variant) {
      case "add": {
        const a = rng.nonZeroInt(15);
        const b = solution + a;
        equationLatex = `x ${a >= 0 ? "+" : "-"} ${Math.abs(a)} = ${b}`;
        equationSpeech = `x ${a >= 0 ? "plus" : "moins"} ${Math.abs(a)} égale ${b}`;
        break;
      }
      case "mul": {
        const a = rng.pick([2, 3, 4, 5, -2, -3]);
        const b = a * solution;
        equationLatex = `${a === -1 ? "-" : a}x = ${b}`;
        equationSpeech = `${a} x égale ${b}`;
        break;
      }
      case "affine": {
        const a = rng.pick([2, 3, 4, 5]);
        const c = rng.nonZeroInt(9);
        const b = a * solution + c;
        equationLatex = `${a}x ${c >= 0 ? "+" : "-"} ${Math.abs(c)} = ${b}`;
        equationSpeech = `${a} x ${c >= 0 ? "plus" : "moins"} ${Math.abs(c)} égale ${b}`;
        break;
      }
    }

    return {
      exoId: this.exoId,
      seed,
      instruction: "Résoudre l'équation :",
      statementLatex: equationLatex,
      statementSpeech: `Résoudre l'équation : ${equationSpeech}. Que vaut x ?`,
      answerMode: "input",
      choices: [],
      fields: [{ key: "x", label: "Solution", kind: "relative", prefixLatex: "x =" }],
      expected: { x: String(solution) },
      solutionLatex: `${equationLatex} \\iff x = ${solution}`,
      check(answers) {
        const x = parseNumericInput(answers["x"] ?? "");
        return x !== null && nearlyEqual(x, solution);
      },
    };
  },
};
