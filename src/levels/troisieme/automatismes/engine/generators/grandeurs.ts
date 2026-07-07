import { parseNumericInput } from "@/components/NumericInput";
import type { ExerciseGenerator, GeneratedExercise } from "../types";

/** Formate une durée décimale en heures pour l'oral et le LaTeX. */
function formatDuree(hours: number): { text: string; speech: string } {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return { text: `${m} min`, speech: `${m} minutes` };
  if (m === 0) return { text: `${h} h`, speech: `${h} heure${h > 1 ? "s" : ""}` };
  return { text: `${h} h ${m} min`, speech: `${h} heures ${m} minutes` };
}

/**
 * Grandeurs quotients : vitesse / distance / durée — 4 sujets sur 7 en 2026
 * (« 2 h 30 à 40 km/h », « 9 km en 45 min », « 90 km/h pour 45 km »).
 * Les triplets (v, t, d) sont construits pour que la grandeur demandée soit
 * entière : c'est du calcul mental, pas de la division posée.
 */
export const grandeurs: ExerciseGenerator = {
  exoId: "3e.grandeurs",
  title: "Vitesse, distance, durée",
  skill: "Utiliser la relation d = v × t avec des durées usuelles",
  points: 1,
  examEligible: true,
  generate(rng, seed): GeneratedExercise {
    const variant = rng.pick(["distance", "vitesse", "duree"] as const);

    // Durées « rondes » de l'épreuve : 30 min, 45 min, 1 h 30, 2 h, 2 h 30.
    let t = rng.pick([0.5, 0.75, 1.5, 2, 2.5]);

    let v: number;
    if (variant === "duree") {
      // La durée demandée doit être ronde : on part d'elle.
      v = rng.pick([40, 60, 80, 90, 120]);
    } else if (variant === "vitesse") {
      v = rng.pick([8, 10, 12, 40, 60, 80]);
    } else {
      v = rng.pick([40, 60, 80, 100, 120]);
    }
    // Garde : la distance de l'énoncé doit rester entière (calcul mental).
    if ((v * t) % 1 !== 0) t = 0.5;
    const distance = v * t;

    const duree = formatDuree(t);

    let instruction: string;
    let speech: string;
    let expected: number;
    let fieldLabel: string;
    let solutionLatex: string;

    switch (variant) {
      case "distance": {
        expected = distance;
        instruction = `Un cycliste roule pendant ${duree.text} à la vitesse de ${v} km/h. Quelle distance parcourt-il ?`;
        speech = `Un cycliste roule pendant ${duree.speech}, à la vitesse de ${v} kilomètres heure. Quelle distance parcourt-il, en kilomètres ?`;
        fieldLabel = "Distance (km)";
        solutionLatex = `d = v \\times t = ${v} \\times ${String(t).replace(".", "{,}")} = ${distance}\\ \\text{km}`;
        break;
      }
      case "vitesse": {
        expected = v;
        instruction = `Une personne parcourt ${distance} km en ${duree.text}. Quelle est sa vitesse moyenne ?`;
        speech = `Une personne parcourt ${distance} kilomètres en ${duree.speech}. Quelle est sa vitesse moyenne, en kilomètres heure ?`;
        fieldLabel = "Vitesse (km/h)";
        solutionLatex = `v = \\dfrac{d}{t} = \\dfrac{${distance}}{${String(t).replace(".", "{,}")}} = ${v}\\ \\text{km/h}`;
        break;
      }
      case "duree": {
        expected = t * 60; // réponse attendue en minutes (toujours entière)
        instruction = `Une voiture roule à ${v} km/h. Combien de temps met-elle pour parcourir ${distance} km ? (réponse en minutes)`;
        speech = `Une voiture roule à ${v} kilomètres heure. Combien de temps met-elle, en minutes, pour parcourir ${distance} kilomètres ?`;
        fieldLabel = "Durée (min)";
        solutionLatex = `t = \\dfrac{d}{v} = \\dfrac{${distance}}{${v}} = ${String(t).replace(".", "{,}")}\\ \\text{h} = ${expected}\\ \\text{min}`;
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
      fields: [{ key: "value", label: fieldLabel, kind: "decimal" }],
      choices: [],
      expected: { value: String(expected).replace(".", ",") },
      solutionLatex,
      check(answers) {
        const given = parseNumericInput(answers["value"] ?? "");
        return given !== null && Math.abs(given - expected) < 1e-9;
      },
    };
  },
};
