import { parseNumericInput } from "@/components/NumericInput";
import { gcd } from "../mathUtils";
import { makeQcm } from "../qcm";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Probabilités en situation d'équiprobabilité — 4 sujets réels sur 5 en
 * 2026 (boules dans un sac, secteurs d'une roue, pâtisseries…).
 *
 * Conformément aux corrigés officiels, une fraction NON simplifiée est
 * acceptée (Métropole 2026 : réponse « 4/20 ») : la validation se fait par
 * produit en croix. Variante QCM (fréquente sur cette typologie) incluse.
 */
export const probabilites: ExerciseGenerator = {
  exoId: "3e.probabilites",
  title: "Probabilités",
  skill: "Attribuer une probabilité dans un cas d'équiprobabilité",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const context = rng.pick(["boules", "roue"] as const);
    const asQcm = rng.bool();

    let favorable: number;
    let total: number;
    let instruction: string;
    let speech: string;

    if (context === "boules") {
      const colors = ["rouges", "bleues", "vertes"] as const;
      const counts = [rng.int(2, 8), rng.int(2, 8), rng.int(2, 8)];
      const target = rng.int(0, 2);
      favorable = counts[target]!;
      total = counts[0]! + counts[1]! + counts[2]!;
      const detail = counts.map((c, i) => `${c} ${colors[i]}`).join(", ");
      instruction = `Un sac contient ${detail} (boules indiscernables au toucher). On tire une boule au hasard. Quelle est la probabilité d'obtenir une boule ${colors[target]!.slice(0, -1)} ?`;
      speech = instruction;
    } else {
      total = rng.pick([8, 10, 12]);
      favorable = rng.int(1, 4);
      instruction = `Une roue de loterie comporte ${total} secteurs identiques, dont ${favorable} sont gagnants. Quelle est la probabilité de gagner ?`;
      speech = instruction;
    }

    const d = gcd(favorable, total);
    const solutionLatex = `p = \\dfrac{${favorable}}{${total}}${
      d > 1 ? ` = \\dfrac{${favorable / d}}{${total / d}}` : ""
    }`;

    if (asQcm) {
      // Distracteurs classiques : inversion, complémentaire, « sur 100 ».
      // Si total = 2 × favorable, le complémentaire serait identique à la
      // bonne réponse — on le remplace.
      const complementaire =
        total - favorable === favorable
          ? `\\dfrac{${favorable + 1}}{${total}}`
          : `\\dfrac{${total - favorable}}{${total}}`;
      const qcm = makeQcm(rng, `\\dfrac{${favorable}}{${total}}`, [
        `\\dfrac{${total}}{${favorable}}`,
        complementaire,
        `\\dfrac{${favorable}}{100}`,
      ]);
      return {
        exoId: this.exoId,
        seed,
        instruction,
        statementLatex: "",
        statementSpeech: speech,
        answerMode: "qcm",
        fields: [],
        choices: qcm.choices,
        expected: qcm.expected,
        solutionLatex,
        check: qcm.check,
      };
    }

    return {
      exoId: this.exoId,
      seed,
      instruction,
      statementLatex: "",
      statementSpeech: `${speech} Donner la réponse sous forme de fraction.`,
      answerMode: "input",
      choices: [],
      fields: [
        { key: "num", label: "Numérateur", kind: "integer" },
        { key: "den", label: "Dénominateur", kind: "integer" },
      ],
      expected: { num: String(favorable), den: String(total) },
      solutionLatex,
      check(answers) {
        const num = parseNumericInput(answers["num"] ?? "");
        const den = parseNumericInput(answers["den"] ?? "");
        if (num === null || den === null) return false;
        if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0 || num < 0) return false;
        // Produit en croix : toute fraction équivalente est juste.
        return num * total === favorable * den;
      },
    };
  },
};
