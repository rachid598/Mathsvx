import { parseNumericInput } from "@/components/NumericInput";
import { nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Conversions d'unités — sujet 0 A (240 min → h) et Polynésie 2026
 * (3,57 L → cm³) : durées, volumes (correspondance L ↔ dm³ ↔ cm³) et
 * longueurs, telles que listées dans la liste indicative Éduscol.
 */
export const conversions: ExerciseGenerator = {
  exoId: "3e.conversions",
  title: "Conversions d'unités",
  skill: "Convertir durées, volumes et longueurs usuels",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["duree-min-h", "duree-h-min", "volume-l-cm3", "longueur-km-m"] as const);

    let instruction: string;
    let speech: string;
    let expected: number;
    let fieldLabel: string;
    let kind: "integer" | "decimal";
    let solutionLatex: string;

    switch (variant) {
      case "duree-min-h": {
        // Multiples de 30 min → réponse entière ou en ,5.
        const minutes = rng.pick([90, 120, 150, 180, 240, 270, 300]);
        expected = minutes / 60;
        kind = "decimal";
        fieldLabel = "Durée (h)";
        instruction = `Un film dure ${minutes} min. Quelle est sa durée en heures ?`;
        speech = `Un film dure ${minutes} minutes. Quelle est sa durée, en heures ?`;
        solutionLatex = `${minutes}\\ \\text{min} = \\dfrac{${minutes}}{60}\\ \\text{h} = ${String(expected).replace(".", "{,}")}\\ \\text{h}`;
        break;
      }
      case "duree-h-min": {
        const hours = rng.pick([1.5, 2, 2.5, 3, 0.75]);
        expected = hours * 60;
        kind = "integer";
        fieldLabel = "Durée (min)";
        const hoursFr = String(hours).replace(".", ",");
        instruction = `Convertir ${hoursFr} h en minutes.`;
        speech = `Convertir ${String(hours).replace(".", " virgule ")} heures en minutes.`;
        solutionLatex = `${hoursFr.replace(",", "{,}")}\\ \\text{h} = ${hoursFr.replace(",", "{,}")} \\times 60 = ${expected}\\ \\text{min}`;
        break;
      }
      case "volume-l-cm3": {
        // 1 L = 1 dm³ = 1000 cm³ (Polynésie 2026 : 3,57 L → 3570 cm³).
        const liters = rng.pick([1.5, 2.5, 3.57, 0.75, 4.2, 6]);
        expected = Number((liters * 1000).toPrecision(12));
        kind = "integer";
        fieldLabel = "Volume (cm³)";
        const litersFr = String(liters).replace(".", ",");
        instruction = `Convertir ${litersFr} L en cm³.`;
        speech = `Convertir ${String(liters).replace(".", " virgule ")} litres en centimètres cubes.`;
        solutionLatex = `${litersFr.replace(",", "{,}")}\\ \\text{L} = ${litersFr.replace(",", "{,}")}\\ \\text{dm}^3 = ${expected}\\ \\text{cm}^3`;
        break;
      }
      case "longueur-km-m": {
        const km = rng.pick([1.2, 2.5, 3.4, 0.8, 5.05]);
        expected = Number((km * 1000).toPrecision(12));
        kind = "integer";
        fieldLabel = "Distance (m)";
        const kmFr = String(km).replace(".", ",");
        instruction = `Convertir ${kmFr} km en mètres.`;
        speech = `Convertir ${String(km).replace(".", " virgule ")} kilomètres en mètres.`;
        solutionLatex = `${kmFr.replace(",", "{,}")}\\ \\text{km} = ${expected}\\ \\text{m}`;
        break;
      }
    }

    return {
      exoId: this.exoId,
      seed,
      instruction,
      statementLatex: "",
      statementSpeech: speech,
      answerMode: "input",
      fields: [{ key: "value", label: fieldLabel, kind }],
      choices: [],
      expected: { value: String(expected).replace(".", ",") },
      solutionLatex,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given !== null && nearlyEqual(given, expected);
      },
    };
  },
};
