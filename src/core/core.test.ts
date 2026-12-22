import { describe, expect, it } from "vitest";
import { forStudent, reduceStats } from "@/core/store/eventLog";
import { normalizeClassCode } from "@/core/onboarding/deepLink";
import { numericError, parseNumericInput } from "@/components/NumericInput";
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

it("sépare le bilan personnel, la classe courante et les essais sans classe", () => {
  const events = [
    makeEvent({ classCode: "3EA" }), makeEvent({ classCode: "3EB" }), makeEvent({}),
    makeEvent({ studentId: "other", classCode: "3EA" }),
  ];
  expect(forStudent(events, "s")).toHaveLength(3);
  expect(forStudent(events, "s", "3EA")).toEqual([events[0]]);
  expect(forStudent(events, "s", "3EC")).toEqual([]);
  expect(forStudent(events, "s", null)).toEqual([events[2]]);
});

it("ne transforme pas une saisie invalide en réponse recevable", () => {
  expect(numericError("4,5", "relative", "num")).toBeTruthy();
  expect(numericError("-49", "integer", "den")).toBeTruthy();
  expect(numericError("0", "integer", "den")).toBeTruthy();
  expect(numericError("45", "relative", "num")).toBeNull();
  expect(numericError("49", "integer", "den")).toBeNull();
  expect(numericError("4,5", "decimal", "value")).toBeNull();
  expect(parseNumericInput("−8")).toBe(-8);
  for (const raw of ["1,2.3", "--3", "1e2", "1-2", "0x10"]) expect(parseNumericInput(raw)).toBeNull();
});
