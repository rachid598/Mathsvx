import { parseNumericInput } from "@/components/NumericInput";
import { gcd } from "../mathUtils";
import { makeQcm } from "../qcm";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Trigonométrie et angles — 4 sujets sur 7 en 2026, toujours sous trois
 * formes SANS calcul de valeur trigonométrique (épreuve sans calculatrice) :
 *  - donner le RAPPORT du cosinus (QCM : AB/BC, AC/BC…) ;
 *  - calculer le troisième angle d'un triangle (somme = 180°) ;
 *  - cosinus comme quotient de deux longueurs données (fraction simplifiable).
 */
export const trigonometrie: ExerciseGenerator = {
  exoId: "3e.trigonometrie",
  title: "Trigonométrie et angles",
  skill: "Rapport du cosinus, somme des angles d'un triangle",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["rapport", "troisieme-angle", "cos-valeur"] as const);

    if (variant === "rapport") {
      // Triangle ABC rectangle en A ; angle aigu en B.
      // cos(ABC) = côté adjacent / hypoténuse = AB / BC.
      const qcm = makeQcm(rng, `\\dfrac{AB}{BC}`, [
        `\\dfrac{AC}{BC}`,
        `\\dfrac{AB}{AC}`,
        `\\dfrac{BC}{AB}`,
      ]);
      return {
        exoId: this.exoId,
        seed,
        instruction:
          "Le triangle ABC est rectangle en A. Quel rapport permet de calculer le cosinus de l'angle ABC ?",
        statementLatex: `\\cos\\left(\\widehat{ABC}\\right) = \\ ?`,
        statementSpeech:
          "Le triangle A B C est rectangle en A. Quel rapport de longueurs est égal au cosinus de l'angle A B C ?",
        answerMode: "qcm",
        fields: [],
        choices: qcm.choices,
        expected: qcm.expected,
        solutionLatex: `\\cos\\left(\\widehat{ABC}\\right) = \\dfrac{\\text{adjacent}}{\\text{hypoténuse}} = \\dfrac{AB}{BC}`,
        check: qcm.check,
      };
    }

    if (variant === "troisieme-angle") {
      // Somme des angles = 180°. Une fois sur deux, triangle rectangle
      // (configuration Asie 2026 : 90° + 40° → 50°).
      const rect = rng.bool();
      const a1 = rect ? 90 : rng.int(35, 80);
      const a2 = rng.int(20, Math.min(70, 170 - a1));
      const expected = 180 - a1 - a2;
      return {
        exoId: this.exoId,
        seed,
        instruction: "Dans le triangle ABC, calculer l'angle Ĉ :",
        statementLatex: `\\widehat{A} = ${a1}°,\\quad \\widehat{B} = ${a2}°,\\quad \\widehat{C} = \\ ?`,
        statementSpeech: `Dans le triangle A B C, l'angle A mesure ${a1} degrés et l'angle B mesure ${a2} degrés. Combien mesure l'angle C, en degrés ?`,
        answerMode: "input",
        fields: [{ key: "angle", label: "Angle Ĉ (en °)", kind: "integer" }],
        choices: [],
        expected: { angle: String(expected) },
        solutionLatex: `\\widehat{C} = 180° - ${a1}° - ${a2}° = ${expected}°`,
        check(answers) {
          const given = parseNumericInput(answers["angle"] ?? "");
          return given === expected;
        },
      };
    }

    // cos-valeur — Métropole 2026 : ED = 6, DF = 10 → cos = 6/10 = 3/5.
    // Couples (adjacent, hypoténuse) qui se simplifient joliment.
    const [adj, hyp] = rng.pick([
      [6, 10],
      [8, 10],
      [9, 15],
      [12, 20],
      [4, 8],
      [6, 8],
    ] as const);
    const d = gcd(adj, hyp);
    return {
      exoId: this.exoId,
      seed,
      instruction: `Le triangle DEF est rectangle en E, avec ED = ${adj} cm et DF = ${hyp} cm. Donner la valeur de cos(EDF) en fraction.`,
      statementLatex: `\\cos\\left(\\widehat{EDF}\\right) = \\dfrac{ED}{DF} = \\ ?`,
      statementSpeech: `Le triangle D E F est rectangle en E. E D égale ${adj} centimètres, et D F égale ${hyp} centimètres. Que vaut le cosinus de l'angle E D F, en fraction ?`,
      answerMode: "input",
      fields: [
        { key: "num", label: "Numérateur", kind: "integer" },
        { key: "den", label: "Dénominateur", kind: "integer" },
      ],
      choices: [],
      expected: { num: String(adj / d), den: String(hyp / d) },
      solutionLatex: `\\cos\\left(\\widehat{EDF}\\right) = \\dfrac{${adj}}{${hyp}} = \\dfrac{${adj / d}}{${hyp / d}}`,
      check(answers) {
        const num = parseNumericInput(answers["num"] ?? "");
        const den = parseNumericInput(answers["den"] ?? "");
        if (num === null || den === null) return false;
        if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0 || num < 0) return false;
        // Équivalence par produit en croix (6/10 et 3/5 acceptés tous deux).
        return num * hyp === adj * den;
      },
    };
  },
};
