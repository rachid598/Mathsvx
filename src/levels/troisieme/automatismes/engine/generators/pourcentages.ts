import { parseNumericInput } from "@/components/NumericInput";
import { frLatexNumber, frSpeechNumber, nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Typologie n°3 DNB 2026 — Pourcentages et évolutions.
 * (Très fréquent : "calculer 30 % de 250", "un prix augmente de 20 %",
 * "quel est le pourcentage d'évolution entre 50 € et 60 € ?")
 *
 * Les valeurs sont construites À REBOURS depuis un résultat propre : jamais
 * de 33,333… en question flash, exactement comme dans les sujets réels.
 */
export const pourcentages: ExerciseGenerator = {
  exoId: "3e.pourcentages",
  title: "Pourcentages",
  skill: "Appliquer un pourcentage, calculer une évolution",
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["apply", "increase", "decrease", "rate"] as const);

    let instruction: string;
    let statementLatex: string;
    let statementSpeech: string;
    let expected: number;
    let solutionLatex: string;
    let fieldLabel: string;

    switch (variant) {
      case "apply": {
        const pct = rng.pick([10, 20, 25, 30, 40, 50, 75]);
        const base = rng.pick([40, 60, 80, 120, 160, 200, 240, 300]);
        expected = (base * pct) / 100;
        instruction = "Calculer :";
        statementLatex = `${pct}\\,\\%\\ \\text{de}\\ ${frLatexNumber(base)}`;
        statementSpeech = `Calculer ${pct} pour cent de ${base}.`;
        solutionLatex = `${pct}\\,\\%\\ \\text{de}\\ ${base} = \\dfrac{${pct}}{100} \\times ${base} = ${frLatexNumber(expected)}`;
        fieldLabel = "Résultat";
        break;
      }
      case "increase":
      case "decrease": {
        const up = variant === "increase";
        const pct = rng.pick([5, 10, 20, 25, 50]);
        const base = rng.pick([40, 60, 80, 120, 200]);
        const coeff = up ? 1 + pct / 100 : 1 - pct / 100;
        expected = Number((base * coeff).toPrecision(12));
        const verb = up ? "augmente" : "diminue";
        instruction = `Un article coûte ${base} €. Son prix ${verb} de ${pct} %.`;
        statementLatex = `\\text{Nouveau prix ?}`;
        statementSpeech = `Un article coûte ${base} euros. Son prix ${verb} de ${pct} pour cent. Quel est le nouveau prix, en euros ?`;
        solutionLatex = `${base} \\times ${frLatexNumber(coeff)} = ${frLatexNumber(expected)}\\ \\text{€}`;
        fieldLabel = "Nouveau prix (€)";
        break;
      }
      case "rate": {
        // Construit (initial, final) depuis un taux entier propre.
        const pct = rng.pick([10, 20, 25, 50]);
        const initial = rng.pick([40, 50, 60, 80, 120, 200]);
        const final = Number((initial * (1 + pct / 100)).toPrecision(12));
        expected = pct;
        instruction = `Un prix passe de ${initial} € à ${final} €.`;
        statementLatex = `\\text{Pourcentage d'augmentation ?}`;
        statementSpeech = `Un prix passe de ${initial} euros à ${frSpeechNumber(final)} euros. Quel est le pourcentage d'augmentation ?`;
        solutionLatex = `\\dfrac{${frLatexNumber(final)} - ${initial}}{${initial}} = \\dfrac{${frLatexNumber(final - initial)}}{${initial}} = ${pct}\\,\\%`;
        fieldLabel = "Pourcentage (%)";
        break;
      }
    }

    return {
      exoId: this.exoId,
      seed,
      instruction,
      statementLatex,
      statementSpeech,
      fields: [{ key: "result", label: fieldLabel, kind: "decimal" }],
      expected: { result: String(expected).replace(".", ",") },
      solutionLatex,
      check(answers) {
        const given = parseNumericInput(answers["result"] ?? "");
        return given !== null && nearlyEqual(given, expected);
      },
    };
  },
};
