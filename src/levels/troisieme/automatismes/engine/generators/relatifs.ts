import { parseNumericInput } from "@/components/NumericInput";
import { nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/** Formate un relatif pour LaTeX avec signe explicite et virgule française. */
function relLatex(v: number): string {
  const s = String(Math.abs(v)).replace(".", "{,}");
  return v < 0 ? `(-${s})` : `(+${s})`;
}

function relSpeech(v: number): string {
  const s = String(Math.abs(v)).replace(".", " virgule ");
  return v < 0 ? `moins ${s}` : `plus ${s}`;
}

/**
 * Calcul avec nombres relatifs (y compris décimaux) — item du carnet
 * d'automatismes et tombé tel quel en Métropole 2026 (−4,7 + 3,5).
 * Les décimaux sont générés en dixièmes entiers : l'arithmétique se fait
 * sur des entiers ×10, donc les résultats sont exacts par construction.
 */
export const relatifs: ExerciseGenerator = {
  exoId: "3e.relatifs",
  title: "Nombres relatifs",
  skill: "Calculer avec des nombres relatifs, y compris décimaux",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["add-decimaux", "soustraction", "multiplication", "division"] as const);

    let a: number, b: number, expected: number;
    let opLatex: string, opSpeech: string;

    switch (variant) {
      case "add-decimaux": {
        // Dixièmes entiers non nuls, signes mélangés (style Métropole).
        const a10 = rng.nonZeroInt(99);
        const b10 = rng.nonZeroInt(99);
        a = a10 / 10;
        b = b10 / 10;
        expected = (a10 + b10) / 10;
        opLatex = "+";
        opSpeech = "plus";
        break;
      }
      case "soustraction": {
        a = rng.nonZeroInt(12);
        b = rng.nonZeroInt(12);
        expected = a - b;
        opLatex = "-";
        opSpeech = "moins";
        break;
      }
      case "multiplication": {
        a = rng.nonZeroInt(9);
        b = rng.nonZeroInt(9);
        expected = a * b;
        opLatex = "\\times";
        opSpeech = "multiplié par";
        break;
      }
      case "division": {
        // Construit à rebours : quotient entier garanti.
        const q = rng.nonZeroInt(9);
        b = rng.nonZeroInt(9);
        a = q * b;
        expected = q;
        opLatex = "\\div";
        opSpeech = "divisé par";
        break;
      }
    }

    const statementLatex = `${relLatex(a)} ${opLatex} ${relLatex(b)}`;

    return {
      exoId: this.exoId,
      seed,
      instruction: "Calculer :",
      statementLatex,
      statementSpeech: `Calculer : ${relSpeech(a)}, ${opSpeech}, ${relSpeech(b)}.`,
      answerMode: "input",
      fields: [{ key: "value", label: "Résultat", kind: "decimal" }],
      choices: [],
      expected: { value: String(expected).replace(".", ",") },
      solutionLatex: `${statementLatex} = ${String(expected).replace(".", "{,}")}`,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given !== null && nearlyEqual(given, expected);
      },
    };
  },
};
