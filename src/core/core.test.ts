import { describe, expect, it } from "vitest";
import { reduceStats } from "@/core/store/eventLog";
import { normalizeClassCode } from "@/core/onboarding/deepLink";
import { parseNumericInput } from "@/components/NumericInput";
import type { ExerciseAttemptEvent } from "@/core/types/events";

function makeEvent(overrides: Partial<ExerciseAttemptEvent>): ExerciseAttemptEvent {
  return {
    id: "id",
    type: "exercise_attempt",
    studentId: "s",
    classCode: null,
    exoId: "3e.test",
    seed: "seed",
    status: "success",
    answerGiven: "{}",
    expectedAnswer: "{}",
    durationMs: 1000,
    createdAt: "2026-01-01T00:00:00.000Z",
    syncedAt: null,
    ...overrides,
  };
}

describe("reduceStats (reducer du log append-only)", () => {
  it("dérive les agrégats sans jamais muter d'état externe", () => {
    const events = [
      makeEvent({ id: "1", exoId: "a", status: "success" }),
      makeEvent({ id: "2", exoId: "a", status: "fail" }),
      makeEvent({ id: "3", exoId: "b", status: "success" }),
    ];
    const stats = reduceStats(events);
    expect(stats.totalAttempts).toBe(3);
    expect(stats.totalSuccess).toBe(2);
    expect(stats.byExoId["a"]).toEqual({ attempts: 2, success: 1 });
    expect(stats.byExoId["b"]).toEqual({ attempts: 1, success: 1 });
  });

  it("est pur : même log → mêmes stats, log vide → zéros", () => {
    const events = [makeEvent({ id: "1" })];
    expect(reduceStats(events)).toEqual(reduceStats(events));
    expect(reduceStats([])).toEqual({ totalAttempts: 0, totalSuccess: 0, byExoId: {} });
  });
});

describe("normalizeClassCode (deep link ?classe=)", () => {
  it("accepte les codes classe légitimes, en les mettant en capitales", () => {
    expect(normalizeClassCode("3EME2-2026")).toBe("3EME2-2026");
    expect(normalizeClassCode("3eme2-2026")).toBe("3EME2-2026");
    expect(normalizeClassCode("  4A-2027 ")).toBe("4A-2027");
  });

  it("rejette les codes malformés (injection, vides, trop longs)", () => {
    expect(normalizeClassCode("")).toBeNull();
    expect(normalizeClassCode("a")).toBeNull();
    expect(normalizeClassCode("-abc")).toBeNull();
    expect(normalizeClassCode("<script>")).toBeNull();
    expect(normalizeClassCode("A".repeat(40))).toBeNull();
  });
});

describe("parseNumericInput (saisie clavier français)", () => {
  it("parse virgule et point, entiers relatifs et décimaux", () => {
    expect(parseNumericInput("12,5")).toBe(12.5);
    expect(parseNumericInput("12.5")).toBe(12.5);
    expect(parseNumericInput("-8")).toBe(-8);
    expect(parseNumericInput(" 7 ")).toBe(7);
  });

  it("rejette les saisies incomplètes", () => {
    expect(parseNumericInput("")).toBeNull();
    expect(parseNumericInput("-")).toBeNull();
    expect(parseNumericInput(".")).toBeNull();
  });
});
