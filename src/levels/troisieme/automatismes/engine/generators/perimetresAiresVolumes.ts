import { parseNumericInput } from "@/components/NumericInput";
import { frLatexNumber, nearlyEqual } from "../mathUtils";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/**
 * Périmètres, aires, volumes — 4 sujets sur 7 en 2026, toujours sur des
 * figures nommées SANS schéma indispensable : périmètre d'un losange (0B),
 * aire d'un triangle rectangle (Polynésie), volume d'un pavé droit (Asie).
 */
export const perimetresAiresVolumes: ExerciseGenerator = {
  exoId: "3e.perimetres-aires-volumes",
  title: "Périmètres, aires, volumes",
  skill: "Appliquer les formules de périmètre, d'aire et de volume",
  points: 0.5,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick([
      "perimetre-losange",
      "perimetre-rectangle",
      "aire-triangle-rectangle",
      "aire-rectangle",
      "volume-pave",
    ] as const);

    let instruction: string;
    let speech: string;
    let expected: number;
    let unit: string;
    let solutionLatex: string;

    switch (variant) {
      case "perimetre-losange": {
        const c = rng.pick([4, 5, 6, 7, 8, 9, 3.5, 4.5]);
        expected = c * 4;
        unit = "cm";
        instruction = `Un losange a des côtés de ${String(c).replace(".", ",")} cm. Quel est son périmètre ?`;
        speech = `Un losange a quatre côtés de ${String(c).replace(".", " virgule ")} centimètres. Quel est son périmètre, en centimètres ?`;
        solutionLatex = `P = 4 \\times ${frLatexNumber(c)} = ${frLatexNumber(expected)}\\ \\text{cm}`;
        break;
      }
      case "perimetre-rectangle": {
        const L = rng.int(6, 12);
        const l = rng.int(2, L - 1);
        expected = 2 * (L + l);
        unit = "cm";
        instruction = `Un rectangle a pour longueur ${L} cm et pour largeur ${l} cm. Quel est son périmètre ?`;
        speech = `Un rectangle a pour longueur ${L} centimètres et pour largeur ${l} centimètres. Quel est son périmètre, en centimètres ?`;
        solutionLatex = `P = 2 \\times (${L} + ${l}) = ${expected}\\ \\text{cm}`;
        break;
      }
      case "aire-triangle-rectangle": {
        // Côtés de l'angle droit pairs → aire entière.
        const a = rng.pick([4, 6, 8, 10]);
        const b = rng.pick([3, 5, 6, 7, 9]);
        expected = (a * b) / 2;
        unit = "cm²";
        instruction = `Le triangle ABC est rectangle en B, avec AB = ${a} cm et BC = ${b} cm. Quelle est son aire ?`;
        speech = `Le triangle A B C est rectangle en B. A B égale ${a} centimètres et B C égale ${b} centimètres. Quelle est son aire, en centimètres carrés ?`;
        solutionLatex = `\\mathcal{A} = \\dfrac{AB \\times BC}{2} = \\dfrac{${a} \\times ${b}}{2} = ${frLatexNumber(expected)}\\ \\text{cm}^2`;
        break;
      }
      case "aire-rectangle": {
        const L = rng.int(5, 12);
        const l = rng.int(2, 9);
        expected = L * l;
        unit = "cm²";
        instruction = `Un rectangle a pour longueur ${L} cm et pour largeur ${l} cm. Quelle est son aire ?`;
        speech = `Un rectangle a pour longueur ${L} centimètres et pour largeur ${l} centimètres. Quelle est son aire, en centimètres carrés ?`;
        solutionLatex = `\\mathcal{A} = ${L} \\times ${l} = ${expected}\\ \\text{cm}^2`;
        break;
      }
      case "volume-pave": {
        // Asie 2026 : 4,5 × 4 × 10 = 180. Une dimension peut être en ,5,
        // appariée à une dimension paire pour garder un volume entier.
        const a = rng.pick([2.5, 3.5, 4.5, 3, 5]);
        const b = rng.pick([2, 4, 6]);
        const c = rng.pick([10, 5, 8]);
        expected = Number((a * b * c).toPrecision(12));
        unit = "cm³";
        instruction = `Un pavé droit a pour dimensions ${String(a).replace(".", ",")} cm, ${b} cm et ${c} cm. Quel est son volume ?`;
        speech = `Un pavé droit a pour dimensions ${String(a).replace(".", " virgule ")} centimètres, ${b} centimètres, et ${c} centimètres. Quel est son volume, en centimètres cubes ?`;
        solutionLatex = `V = ${frLatexNumber(a)} \\times ${b} \\times ${c} = ${frLatexNumber(expected)}\\ \\text{cm}^3`;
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
      fields: [{ key: "value", label: `Résultat (${unit})`, kind: "decimal" }],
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
