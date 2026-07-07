import { parseNumericInput } from "@/components/NumericInput";
import { gcd, reduceFraction } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Typologie n°2 DNB 2026 — Calcul de fractions.
 * (Récurrent sur tous les centres : somme avec mise au même dénominateur
 * simple, ou produit, résultat exigé sous forme irréductible.)
 *
 * La réponse est saisie en deux champs (numérateur / dénominateur) — pas de
 * touche "/" sur un pavé numérique. La fraction doit être IRRÉDUCTIBLE,
 * comme l'exige la consigne du Brevet : 6/8 est compté faux si on attend 3/4.
 */
export const fractions: ExerciseGenerator = {
  exoId: "3e.calcul-fractions",
  title: "Calcul de fractions",
  skill: "Additionner et multiplier des fractions, forme irréductible",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["sum-same-den", "sum-multiple-den", "product"] as const);

    let n1: number, d1: number, n2: number, d2: number;
    let opLatex: string, opSpeech: string;
    let resNum: number, resDen: number;

    switch (variant) {
      case "sum-same-den": {
        d1 = d2 = rng.pick([5, 7, 9, 11, 13]);
        n1 = rng.int(1, d1 - 1);
        n2 = rng.int(1, d1 - 1);
        // Évite un résultat entier (ex: 3/7 + 4/7) : la saisie attendue
        // resterait 1/1, déroutante pour un élève.
        if ((n1 + n2) % d1 === 0) n2 = n2 === 1 ? 2 : n2 - 1;
        opLatex = "+";
        opSpeech = "plus";
        resNum = n1 + n2;
        resDen = d1;
        break;
      }
      case "sum-multiple-den": {
        // Dénominateurs multiples l'un de l'autre : 3 et 6, 4 et 12...
        d1 = rng.pick([2, 3, 4, 5]);
        const k = rng.int(2, 3);
        d2 = d1 * k;
        n1 = rng.int(1, d1 - 1);
        n2 = rng.int(1, d2 - 1);
        opLatex = "+";
        opSpeech = "plus";
        resNum = n1 * k + n2;
        resDen = d2;
        break;
      }
      case "product": {
        d1 = rng.int(2, 9);
        d2 = rng.int(2, 9);
        n1 = rng.int(1, 9);
        n2 = rng.int(1, 9);
        opLatex = "\\times";
        opSpeech = "multiplié par";
        resNum = n1 * n2;
        resDen = d1 * d2;
        break;
      }
    }

    const reduced = reduceFraction(resNum, resDen);

    return {
      exoId: this.exoId,
      seed,
      instruction: "Calculer et donner le résultat sous forme irréductible :",
      statementLatex: `\\dfrac{${n1}}{${d1}} ${opLatex} \\dfrac{${n2}}{${d2}}`,
      statementSpeech: `Calculer ${n1} sur ${d1}, ${opSpeech} ${n2} sur ${d2}. Donner le résultat sous forme de fraction irréductible.`,
      answerMode: "input",
      choices: [],
      fields: [
        { key: "num", label: "Numérateur", kind: "relative" },
        { key: "den", label: "Dénominateur", kind: "integer" },
      ],
      expected: { num: String(reduced.num), den: String(reduced.den) },
      solutionLatex: `\\dfrac{${n1}}{${d1}} ${opLatex} \\dfrac{${n2}}{${d2}} = \\dfrac{${reduced.num}}{${reduced.den}}`,
      check(answers) {
        const num = parseNumericInput(answers["num"] ?? "");
        const den = parseNumericInput(answers["den"] ?? "");
        if (num === null || den === null) return false;
        if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0) return false;
        // Exactitude + irréductibilité (consigne du Brevet).
        return num === reduced.num && den === reduced.den && gcd(num, den) === 1;
      },
    };
  },
};
