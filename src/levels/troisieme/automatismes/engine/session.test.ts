import { it, expect } from "vitest";
import { buildSession, buildExamSession, replayExercise } from "./registry";
import { buildChallenge, type HistoryEntry } from "./challenge";
import { restoreExam } from "../examStore";

it("couvre les 17 thèmes en deux séries, sans doublons internes", () => {
  let previous: string[] = [];
  for (let i = 0; i < 1000; i++) {
    const ids = buildSession(10, previous).map((e) => e.exoId);
    expect(new Set(ids).size).toBe(10);
    if (i) expect(new Set([...previous, ...ids]).size).toBe(17);
    previous = ids;
  }
});

it("présente la valeur décimale à l'écran et à la synthèse vocale pour tous les exposants", () => {
  const seen = new Set<number>();
  for (let i = 1; i <= 10000; i++) {
    const seed = (i / 10001).toString(36).slice(2, 12);
    const q = replayExercise("3e.ecriture-scientifique", seed)!;
    const value = q.statementLatex.split(" = ")[0]!.replaceAll("\\,", "").replace("{,}", ".");
    const n = Number(q.expected.exponent);
    seen.add(n);
    expect(value).toMatch(/^\d+(\.\d+)?$/);
    expect(q.statementSpeech).toContain("de " + value.replace(".", " virgule ") + ",");
    expect(Number(value)).toBe(Number(q.expected.mantissa!.replace(",", ".") + "e" + n));
  }
  expect(seen.size).toBe(11);
});

it("recrée à l'identique une épreuve enregistrée, avec ses points", () => {
  const session = buildExamSession();
  const restored = restoreExam({
    version: 1, id: "exam", deadline: 150, results: [],
    questions: session.map(({ exercise, points }) =>
      ({ exoId: exercise.exoId, seed: exercise.seed, points })),
  });
  const printable = (q: typeof session) => JSON.parse(JSON.stringify(q));
  expect(printable(restored!)).toEqual(printable(session));
});

const errors: HistoryEntry[] = ["3e.calcul-fractions", "3e.ecriture-scientifique"].map((exoId, i) =>
  ({ exoId, seed: "00ins1vdva", status: "fail", createdAt: "2026-10-0" + (i + 1) }));

it("reprend deux erreurs, change les calculs et choisit deux thèmes peu vus", () => {
  const q = buildChallenge(errors);
  expect(q.map((x) => x.step)).toEqual(["replay", "replay", "variant", "variant", "discovery", "discovery"]);
  expect(q[0]!.exercise.statementLatex).toContain("0{,}000000967");
  expect(q[1]!.exercise.expected).toEqual({ num: "45", den: "49" });
  expect(q[3]!.exercise.statementSpeech).toContain("multiplié par");
  for (const i of [0, 1]) {
    expect(q[i + 2]!.exercise.exoId).toBe(q[i]!.exercise.exoId);
    expect(q[i + 2]!.exercise.statementSpeech).not.toBe(q[i]!.exercise.statementSpeech);
  }
  expect(new Set(q.map((x) => x.exercise.exoId)).size).toBe(4);
});

it("complète un historique vide ou partiel et retire une reprise réussie", () => {
  expect(buildChallenge([]).map((q) => q.step)).toEqual([
    "practice", "practice", "variant", "variant", "discovery", "discovery",
  ]);
  const q = buildChallenge([...errors,
    { ...errors[0]!, createdAt: "2026-11-02", status: "success" },
    { ...errors[0]!, createdAt: "2026-11-03", exoId: "ancien-theme" },
  ]);
  expect(q[0]!.step).toBe("replay");
  expect(q[1]!.step).toBe("practice");
});
