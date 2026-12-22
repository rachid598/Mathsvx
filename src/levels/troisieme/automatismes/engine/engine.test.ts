import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/rng";
import { numericError, parseNumericInput } from "@/components/NumericInput";
import { gcd } from "./mathUtils";
import {
  buildExamSession,
  EXAM_LENGTH,
  EXAM_TOTAL_POINTS,
  GENERATORS_3E,
  replayExercise,
} from "./registry";

const SEED_COUNT = 500;
const seeds = Array.from({ length: SEED_COUNT }, (_, i) => `test-seed-${i}`);

/**
 * Tests de propriétés : chaque générateur est une fonction pure seedée —
 * on le rejoue sur 500 seeds et on vérifie les invariants qui, s'ils
 * cassent, produisent des questions fausses ou insolubles en classe.
 */
describe.each(GENERATORS_3E.map((g) => [g.exoId, g] as const))("%s", (_exoId, generator) => {
  it("génère 500 exercices valides et auto-cohérents", () => {
    for (const seed of seeds) {
      const exo = generator.generate(createRng(`${generator.exoId}:${seed}`), seed);

      // Métadonnées minimales.
      expect(exo.exoId).toBe(generator.exoId);
      expect(exo.instruction.length).toBeGreaterThan(0);
      expect(exo.statementSpeech.length).toBeGreaterThan(0);
      expect(exo.solutionLatex.length).toBeGreaterThan(0);

      if (exo.answerMode === "qcm") {
        // QCM : exactement 4 propositions uniques, la bonne réponse est
        // désignée par un index valide, check accepte l'index attendu et
        // rejette tous les autres.
        expect(exo.choices).toHaveLength(4);
        expect(new Set(exo.choices).size).toBe(4);
        expect(exo.fields).toHaveLength(0);
        const correct = Number(exo.expected["choice"]);
        expect(Number.isInteger(correct)).toBe(true);
        expect(correct).toBeGreaterThanOrEqual(0);
        expect(correct).toBeLessThan(4);
        for (let i = 0; i < 4; i++) {
          expect(exo.check({ choice: String(i) })).toBe(i === correct);
        }
      } else {
        // Saisie libre : 1-2 champs, la réponse canonique passe check(),
        // et elle est bien parsable au format clavier français.
        expect(exo.fields.length).toBeGreaterThanOrEqual(1);
        expect(exo.fields.length).toBeLessThanOrEqual(2);
        expect(exo.choices).toHaveLength(0);
        for (const field of exo.fields) {
          const value = exo.expected[field.key];
          expect(value, `champ ${field.key} sans réponse attendue`).toBeDefined();
          expect(parseNumericInput(value!)).not.toBeNull();
          expect(numericError(value!, field.kind, field.key)).toBeNull();
        }
        expect(exo.check(exo.expected)).toBe(true);
        // Une réponse vide ne doit jamais passer.
        expect(exo.check({})).toBe(false);
      }
    }
  });

  it("est déterministe : même seed → même exercice", () => {
    const a = generator.generate(createRng(`${generator.exoId}:fixed`), "fixed");
    const b = generator.generate(createRng(`${generator.exoId}:fixed`), "fixed");
    expect(a.statementLatex).toBe(b.statementLatex);
    expect(a.instruction).toBe(b.instruction);
    expect(a.expected).toEqual(b.expected);
    expect(a.choices).toEqual(b.choices);
  });
});

describe("invariants spécifiques", () => {
  it("3e.calcul-fractions : la réponse attendue est toujours irréductible", () => {
    const generator = GENERATORS_3E.find((g) => g.exoId === "3e.calcul-fractions")!;
    for (const seed of seeds) {
      const exo = generator.generate(createRng(`${generator.exoId}:${seed}`), seed);
      const num = Number(exo.expected["num"]);
      const den = Number(exo.expected["den"]);
      expect(den).toBeGreaterThan(0);
      expect(gcd(num, den)).toBe(1);
      // Une fraction équivalente NON réduite doit être refusée.
      expect(exo.check({ num: String(num * 2), den: String(den * 2) })).toBe(false);
    }
  });

  it("3e.probabilites (saisie) : une fraction équivalente non réduite est acceptée", () => {
    const generator = GENERATORS_3E.find((g) => g.exoId === "3e.probabilites")!;
    let checked = 0;
    for (const seed of seeds) {
      const exo = generator.generate(createRng(`${generator.exoId}:${seed}`), seed);
      if (exo.answerMode !== "input") continue;
      const num = Number(exo.expected["num"]);
      const den = Number(exo.expected["den"]);
      expect(exo.check({ num: String(num * 3), den: String(den * 3) })).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("3e.ecriture-scientifique : une mantisse hors [1, 10[ est refusée même si numériquement exacte", () => {
    const generator = GENERATORS_3E.find((g) => g.exoId === "3e.ecriture-scientifique")!;
    const exo = generator.generate(createRng(`${generator.exoId}:fixed`), "fixed");
    const mantissa = parseNumericInput(exo.expected["mantissa"]!)!;
    const exponent = parseNumericInput(exo.expected["exponent"]!)!;
    // 54,3 × 10^(n-1) vaut le même nombre mais n'est pas normalisé.
    expect(
      exo.check({
        mantissa: String(mantissa * 10).replace(".", ","),
        exponent: String(exponent - 1),
      }),
    ).toBe(false);
  });
});

describe("replayExercise", () => {
  it("re-génère exactement l'exercice depuis (exoId, seed) du log d'événements", () => {
    for (const generator of GENERATORS_3E) {
      const seed = "replay-me";
      const original = generator.generate(createRng(`${generator.exoId}:${seed}`), seed);
      const replayed = replayExercise(generator.exoId, seed);
      expect(replayed).not.toBeNull();
      expect(replayed!.statementLatex).toBe(original.statementLatex);
      expect(replayed!.expected).toEqual(original.expected);
    }
  });

  it("retourne null pour un exoId inconnu", () => {
    expect(replayExercise("3e.inexistant", "x")).toBeNull();
  });
});

describe("buildExamSession", () => {
  it("respecte le format DNB : 9 questions, 6 points, typologies éligibles uniquement", () => {
    for (let i = 0; i < 50; i++) {
      const session = buildExamSession();
      expect(session).toHaveLength(EXAM_LENGTH);
      const total = session.reduce((s, q) => s + q.points, 0);
      expect(total).toBe(EXAM_TOTAL_POINTS);
      for (const q of session) {
        const generator = GENERATORS_3E.find((g) => g.exoId === q.exercise.exoId)!;
        expect(generator.examEligible).toBe(true);
        expect(q.points).toBe(generator.points);
      }
      // Pas deux fois la même typologie.
      const ids = session.map((q) => q.exercise.exoId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
