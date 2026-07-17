import { parseNumericInput } from "@/components/NumericInput";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/** "5x^2 - 4x + 7" avec signes propres (jamais "+ -4x"). */
function polyLatex(a: number, b: number, c: number): string {
  let out = a === 1 ? "x^2" : `${a}x^2`;
  if (b !== 0) out += ` ${b > 0 ? "+" : "-"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x`;
  if (c !== 0) out += ` ${c > 0 ? "+" : "-"} ${Math.abs(c)}`;
  return out;
}

function polySpeech(a: number, b: number, c: number): string {
  let out = a === 1 ? "x au carré" : `${a} x au carré`;
  if (b !== 0) out += `, ${b > 0 ? "plus" : "moins"} ${Math.abs(b)} x`;
  if (c !== 0) out += `, ${c > 0 ? "plus" : "moins"} ${Math.abs(c)}`;
  return out;
}

/**
 * Valeur d'une expression algébrique — item du carnet d'automatismes
 * (« Calculer 5x² − 4x + 7 pour x = −2 »), avec puissances mais « sans
 * technicité excessive » : coefficients petits, x entier dans [−3 ; 3].
 */
export const expressions: ExerciseGenerator = {
  exoId: "3e.expressions",
  title: "Valeur d'une expression",
  skill: "Calculer la valeur d'une expression algébrique",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const a = rng.int(1, 5);
    const b = rng.nonZeroInt(6);
    const c = rng.nonZeroInt(9);
    const x = rng.nonZeroInt(3);
    const expected = a * x * x + b * x + c;

    const expr = polyLatex(a, b, c);
    const xFr = String(x);

    return {
      exoId: this.exoId,
      seed,
      instruction: `Calculer la valeur de l'expression pour x = ${xFr} :`,
      statementLatex: expr,
      statementSpeech: `Calculer la valeur de l'expression ${polySpeech(a, b, c)}, pour x égale ${xFr}.`,
      answerMode: "input",
      fields: [{ key: "value", label: "Valeur", kind: "relative" }],
      choices: [],
      expected: { value: String(expected) },
      solutionLatex: `${expr} = ${a === 1 ? "" : `${a} \\times `}(${xFr})^2 ${b > 0 ? "+" : "-"} ${Math.abs(b)} \\times (${xFr}) ${c > 0 ? "+" : "-"} ${Math.abs(c)} = ${expected}`,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given === expected;
      },
    };
  },
};
