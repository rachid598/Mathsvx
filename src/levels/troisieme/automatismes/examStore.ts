import { getDb } from "@/core/store/db";
import type { ExamState } from "@/core/types/activity";
import type { AnonymousProfile } from "@/core/types/profile";
import { uuid } from "@/lib/uuid";
import { classKey, makeAttempt } from "./attempt";
import type { ExerciseResult } from "./components/ExerciseCard";
import { buildExamSession, EXAM_DURATION_MS, replayExercise } from "./engine/registry";

export function restoreExam(state: ExamState) {
  if (state.version !== 1) return null;
  const questions = [];
  for (const { exoId, seed, points } of state.questions) {
    const exercise = replayExercise(exoId, seed);
    if (!exercise) return null;
    questions.push({ exercise, points });
  }
  return questions;
}

export async function openExam(key: string) {
  const db = await getDb();
  const tx = db.transaction("exams", "readwrite");
  const saved = await tx.store.get(key);
  const state: ExamState = saved ?? {
    id: uuid(),
    version: 1,
    deadline: Date.now() + EXAM_DURATION_MS,
    questions: buildExamSession().map(({ exercise, points }) =>
      ({ exoId: exercise.exoId, seed: exercise.seed, points })),
    results: [],
  };
  if (!saved) await tx.store.add(state, key);
  await tx.done;
  return { state, resumed: Boolean(saved) };
}

// L'événement et la progression sont validés ensemble. Un onglet en retard
// récupère l'état courant sans enregistrer une deuxième réponse.
export async function answerExam(profile: AnonymousProfile, shown: ExamState, result: ExerciseResult) {
  const db = await getDb();
  const key = classKey(profile);
  const tx = db.transaction(["exams", "events"], "readwrite");
  const store = tx.objectStore("exams");
  const state = await store.get(key);
  if (!state || state.id !== shown.id) return null;
  const question = state.questions[state.results.length];
  if (state.results.length === shown.results.length && Date.now() < state.deadline &&
      question?.exoId === result.exercise.exoId && question.seed === result.exercise.seed) {
    const { answers, correct, durationMs } = result;
    state.results.push({ answers, correct, durationMs });
    await tx.objectStore("events").add(makeAttempt(profile, result));
    await store.put(state, key);
  }
  await tx.done;
  return state;
}

export async function closeExam(key: string, id: string) {
  const tx = (await getDb()).transaction("exams", "readwrite");
  if ((await tx.store.get(key))?.id === id) await tx.store.delete(key);
  await tx.done;
}
