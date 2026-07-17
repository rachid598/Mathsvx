import { parseNumericInput } from "@/components/NumericInput";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Carrés des entiers de 1 à 12 — item explicite de la liste indicative et
 * du carnet d'automatismes (« Connaitre les carrés des nombres entiers
 * compris entre 1 et 12 »). Sens direct (8² = ?) et réciproque
 * (quel entier positif a pour carré 81 ?).
 */
export const carres: ExerciseGenerator = {
  exoId: "3e.carres",
  title: "Carrés de 1 à 12",
  skill: "Connaître les carrés des entiers de 1 à 12",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const n = rng.int(2, 12);
    const direct = rng.bool();

    if (direct) {
      return {
        exoId: this.exoId,
        seed,
        instruction: "Calculer :",
        statementLatex: `${n}^2`,
        statementSpeech: `Calculer ${n} au carré.`,
        answerMode: "input",
        fields: [{ key: "value", label: "Résultat", kind: "integer" }],
        choices: [],
        expected: { value: String(n * n) },
        solutionLatex: `${n}^2 = ${n} \\times ${n} = ${n * n}`,
        check(answers) {
          const given = parseNumericInput(answers["value"] ?? "");
          return given === n * n;
        },
      };
    }

    return {
      exoId: this.exoId,
      seed,
      instruction: `Quel nombre entier positif a pour carré ${n * n} ?`,
      statementLatex: `x^2 = ${n * n}`,
      statementSpeech: `Quel nombre entier positif a pour carré ${n * n} ?`,
      answerMode: "input",
      fields: [{ key: "value", label: "Nombre", kind: "integer" }],
      choices: [],
      expected: { value: String(n) },
      solutionLatex: `${n}^2 = ${n * n}`,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given === n;
      },
    };
  },
};
