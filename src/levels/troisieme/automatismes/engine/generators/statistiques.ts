import { parseNumericInput } from "@/components/NumericInput";
import { nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Statistiques — LA typologie la plus fréquente du corpus 2026 (6 sujets
 * sur 7) : médiane d'une petite série non triée (y compris températures
 * négatives, cf. Centres étrangers), et moyenne de 4-5 notes.
 * Les séries sont construites à rebours depuis un résultat propre.
 */
export const statistiques: ExerciseGenerator = {
  exoId: "3e.statistiques",
  title: "Médiane et moyenne",
  skill: "Déterminer la médiane / la moyenne d'une petite série",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["mediane", "mediane-relatifs", "moyenne"] as const);

    let values: number[];
    let expected: number;
    let noun: string;

    if (variant === "moyenne") {
      noun = "moyenne";
      // Moyenne entière garantie : écarts appariés (+d/−d) de somme nulle
      // autour de la moyenne — toutes les notes restent dans [4, 19].
      const count = rng.pick([4, 5]);
      const mean = rng.int(8, 15);
      const d = rng.int(1, 4);
      const e = rng.int(0, 3);
      const deviations = count === 4 ? [d, -d, e, -e] : [d, -d, e, -e, 0];
      values = deviations.map((dev) => mean + dev);
      for (let i = values.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [values[i], values[j]] = [values[j]!, values[i]!];
      }
      expected = mean;
    } else {
      noun = "médiane";
      const count = rng.pick([5, 7, 9]);
      const relative = variant === "mediane-relatifs";
      const pool = new Set<number>();
      while (pool.size < count) {
        pool.add(relative ? rng.int(-9, 12) : rng.int(1, 25));
      }
      const sorted = [...pool].sort((a, b) => a - b);
      expected = sorted[(count - 1) / 2]!;
      // Présentation NON triée, comme dans les sujets réels.
      values = [...sorted];
      for (let i = values.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [values[i], values[j]] = [values[j]!, values[i]!];
      }
    }

    const listLatex = values.join("~;~");
    const listSpeech = values.join(", ");
    const context = variant === "mediane-relatifs" ? "de températures (en °C)" : "de notes";

    return {
      exoId: this.exoId,
      seed,
      instruction: `Déterminer la ${noun} de cette série ${context} :`,
      statementLatex: listLatex,
      statementSpeech: `Voici une série ${context} : ${listSpeech}. Quelle est la ${noun} de cette série ?`,
      answerMode: "input",
      choices: [],
      fields: [
        {
          key: "value",
          label: noun === "moyenne" ? "Moyenne" : "Médiane",
          kind: variant === "mediane-relatifs" ? "relative" : "decimal",
        },
      ],
      expected: { value: String(expected).replace(".", ",") },
      solutionLatex:
        noun === "médiane"
          ? `${[...values].sort((a, b) => a - b).join("~;~")} \\rightarrow \\text{médiane} = ${expected}`
          : `\\dfrac{${values.join("+")}}{${values.length}} = ${String(expected).replace(".", "{,}")}`,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given !== null && nearlyEqual(given, expected);
      },
    };
  },
};
