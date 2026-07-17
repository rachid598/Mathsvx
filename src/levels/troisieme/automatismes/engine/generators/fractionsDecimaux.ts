import { parseNumericInput } from "@/components/NumericInput";
import { nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/** Fractions simples au programme (liste indicative) : [num, den, décimal]. */
const SIMPLE_FRACTIONS: readonly (readonly [number, number, number])[] = [
  [1, 2, 0.5],
  [1, 4, 0.25],
  [3, 4, 0.75],
  [3, 2, 1.5],
  [1, 5, 0.2],
  [2, 5, 0.4],
  [1, 10, 0.1],
  [7, 10, 0.7],
];

/**
 * Écritures fraction ↔ décimal, fraction d'un nombre et pourcentages
 * simples — cœur du carnet d'automatismes (« 0,75 = 3/4 », « le tiers de
 * 18 », « 25 % de 16 ») et tombé en Métropole 2026 (Q1) et sujets 0.
 */
export const fractionsDecimaux: ExerciseGenerator = {
  exoId: "3e.fractions-decimaux",
  title: "Fractions et écritures",
  skill: "Passer entre fraction, décimal et pourcentage simples",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick([
      "decimal-vers-fraction",
      "fraction-vers-decimal",
      "fraction-de-nombre",
      "pourcentage-simple",
    ] as const);

    switch (variant) {
      case "decimal-vers-fraction": {
        const [num, den, value] = rng.pick(SIMPLE_FRACTIONS);
        const valueFr = String(value).replace(".", ",");
        return {
          exoId: this.exoId,
          seed,
          instruction: `Écrire ${valueFr} sous forme de fraction :`,
          statementLatex: `${valueFr.replace(",", "{,}")} = \\dfrac{?}{?}`,
          statementSpeech: `Écrire ${String(value).replace(".", " virgule ")} sous forme de fraction.`,
          answerMode: "input",
          fields: [
            { key: "num", label: "Numérateur", kind: "integer" },
            { key: "den", label: "Dénominateur", kind: "integer" },
          ],
          choices: [],
          expected: { num: String(num), den: String(den) },
          solutionLatex: `${valueFr.replace(",", "{,}")} = \\dfrac{${num}}{${den}}`,
          check(answers) {
            const n = parseNumericInput(answers["num"] ?? "");
            const d = parseNumericInput(answers["den"] ?? "");
            if (n === null || d === null) return false;
            if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 0 || n < 0) return false;
            // Toute fraction équivalente est juste (75/100 comme 3/4).
            return n * den === num * d;
          },
        };
      }
      case "fraction-vers-decimal": {
        const [num, den, value] = rng.pick(SIMPLE_FRACTIONS);
        return {
          exoId: this.exoId,
          seed,
          instruction: "Donner l'écriture décimale :",
          statementLatex: `\\dfrac{${num}}{${den}}`,
          statementSpeech: `Donner l'écriture décimale de ${num} sur ${den}.`,
          answerMode: "input",
          fields: [{ key: "value", label: "Écriture décimale", kind: "decimal" }],
          choices: [],
          expected: { value: String(value).replace(".", ",") },
          solutionLatex: `\\dfrac{${num}}{${den}} = ${num} \\div ${den} = ${String(value).replace(".", "{,}")}`,
          check(answers) {
            const given = parseNumericInput(answers["value"] ?? "");
            return given !== null && nearlyEqual(given, value);
          },
        };
      }
      case "fraction-de-nombre": {
        // « le tiers de 18 » : construit à rebours pour un résultat entier.
        const [label, divisor] = rng.pick([
          ["la moitié", 2],
          ["le tiers", 3],
          ["le quart", 4],
        ] as const);
        const result = rng.int(3, 12);
        const base = result * divisor;
        return {
          exoId: this.exoId,
          seed,
          instruction: `Calculer ${label} de ${base} :`,
          statementLatex: "",
          statementSpeech: `Calculer ${label} de ${base}.`,
          answerMode: "input",
          fields: [{ key: "value", label: "Résultat", kind: "integer" }],
          choices: [],
          expected: { value: String(result) },
          solutionLatex: `${base} \\div ${divisor} = ${result}`,
          check(answers) {
            const given = parseNumericInput(answers["value"] ?? "");
            return given === result;
          },
        };
      }
      case "pourcentage-simple": {
        // a % avec a ∈ {50, 25, 10, 1} : résultat entier par construction.
        const pct = rng.pick([50, 25, 10, 1] as const);
        const factor = 100 / pct; // 2, 4, 10, 100
        const result = rng.int(2, 12);
        const base = result * factor;
        return {
          exoId: this.exoId,
          seed,
          instruction: "Calculer :",
          statementLatex: `${pct}\\,\\%\\ \\text{de}\\ ${base}`,
          statementSpeech: `Calculer ${pct} pour cent de ${base}.`,
          answerMode: "input",
          fields: [{ key: "value", label: "Résultat", kind: "decimal" }],
          choices: [],
          expected: { value: String(result) },
          solutionLatex: `${pct}\\,\\%\\ \\text{de}\\ ${base} = ${base} \\div ${factor} = ${result}`,
          check(answers) {
            const given = parseNumericInput(answers["value"] ?? "");
            return given !== null && nearlyEqual(given, result);
          },
        };
      }
    }
  },
};
