import { parseNumericInput } from "@/components/NumericInput";
import { frLatexNumber, nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Typologie n°1 DNB 2026 — Écriture scientifique.
 * (Sujets 0 A/B 2026 et annales : "Donner l'écriture scientifique de
 * 5 430 000" / "0,00072 = 7,2 × 10⁻⁴ : vrai ou faux ?")
 *
 * L'élève saisit la mantisse a (1 ≤ a < 10) et l'exposant n tels que
 * N = a × 10^n. La validation accepte toute saisie numériquement exacte,
 * mais exige la forme normalisée (mantisse dans [1, 10[), comme au Brevet.
 */
export const ecritureScientifique: ExerciseGenerator = {
  exoId: "3e.ecriture-scientifique",
  title: "Écriture scientifique",
  skill: "Utiliser les puissances de 10 et la notation scientifique",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    // Mantisse à 2 ou 3 chiffres significatifs, ex : 5,43 ou 7,2.
    const digits = rng.bool()
      ? rng.int(11, 99) / 10 // ex: 7,2
      : rng.int(101, 999) / 100; // ex: 5,43
    const big = rng.bool();
    const exponent = big ? rng.int(3, 8) : -rng.int(3, 7);
    // Une conversion en Number réintroduirait la notation « e-7 ».
    const significant = String(digits).replace(".", "");
    const decimal = big
      ? significant.padEnd(exponent + 1, "0")
      : "0." + "0".repeat(-exponent - 1) + significant;
    const valueLatex = big ? frLatexNumber(Number(decimal)) : decimal.replace(".", "{,}");
    const valueSpeech = decimal.replace(".", " virgule ");

    const expectedMantissa = digits;
    const expectedExponent = exponent;

    return {
      exoId: this.exoId,
      seed,
      instruction: "Donner l'écriture scientifique :",
      statementLatex: `${valueLatex} = a \\times 10^{n}`,
      statementSpeech: `Donner l'écriture scientifique de ${valueSpeech}, sous la forme a fois dix puissance n. Quelle est la valeur de a, et celle de n ?`,
      answerMode: "input",
      choices: [],
      fields: [
        { key: "mantissa", label: "Nombre a", kind: "decimal", prefixLatex: "a =" },
        { key: "exponent", label: "Exposant n", kind: "relative", prefixLatex: "n =" },
      ],
      expected: {
        mantissa: String(expectedMantissa).replace(".", ","),
        exponent: String(expectedExponent),
      },
      solutionLatex: `${valueLatex} = ${frLatexNumber(expectedMantissa)} \\times 10^{${expectedExponent}}`,
      check(answers) {
        const a = parseNumericInput(answers["mantissa"] ?? "");
        const n = parseNumericInput(answers["exponent"] ?? "");
        if (a === null || n === null) return false;
        // Forme normalisée exigée : 1 ≤ a < 10, n entier.
        if (a < 1 || a >= 10 || !Number.isInteger(n)) return false;
        return nearlyEqual(a, expectedMantissa) && n === expectedExponent;
      },
    };
  },
};
