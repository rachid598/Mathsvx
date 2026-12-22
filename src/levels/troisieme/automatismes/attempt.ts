import type { ExerciseAttemptEvent } from "@/core/types/events";
import type { AnonymousProfile } from "@/core/types/profile";
import { uuid } from "@/lib/uuid";
import type { ExerciseResult } from "./components/ExerciseCard";

export function makeAttempt(profile: AnonymousProfile, result: ExerciseResult): ExerciseAttemptEvent {
  return {
    id: uuid(),
    type: "exercise_attempt",
    studentId: profile.studentId,
    classCode: profile.classCode,
    exoId: result.exercise.exoId,
    seed: result.exercise.seed,
    status: result.correct ? "success" : "fail",
    answerGiven: JSON.stringify(result.answers),
    expectedAnswer: JSON.stringify(result.exercise.expected),
    durationMs: result.durationMs,
    createdAt: new Date().toISOString(),
    syncedAt: null,
  };
}

export function classKey(profile: AnonymousProfile) {
  return JSON.stringify([profile.studentId, profile.classCode]);
}
