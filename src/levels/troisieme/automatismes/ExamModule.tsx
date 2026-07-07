import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, RotateCcw, TimerIcon, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MathText } from "@/components/MathText";
import { uuid } from "@/lib/uuid";
import { appendEvent } from "@/core/store/eventLog";
import { trySyncNow } from "@/core/sync/syncEngine";
import { useProfileStore } from "@/state/useProfileStore";
import type { ExerciseAttemptEvent } from "@/core/types/events";
import {
  buildExamSession,
  EXAM_DURATION_MS,
  EXAM_TOTAL_POINTS,
  type ExamQuestion,
} from "./engine/registry";
import { ExerciseCard, type ExerciseResult } from "./components/ExerciseCard";

interface AnsweredQuestion {
  question: ExamQuestion;
  result: ExerciseResult | null; // null = non répondue (temps écoulé)
}

/**
 * Épreuve blanche au format exact du DNB 2026 : 9 questions, 6 points,
 * 20 minutes chrono global, panachage saisie libre / QCM, et — comme le
 * jour J — AUCUN feedback entre les questions : la correction complète
 * n'arrive qu'à la fin. Chaque réponse est loguée en événement immuable
 * au moment de la validation (le mode avion ne perd rien).
 */
export function ExamModule() {
  const profile = useProfileStore((s) => s.profile);
  const [session, setSession] = useState<ExamQuestion[]>(() => buildExamSession());
  const [answered, setAnswered] = useState<AnsweredQuestion[]>([]);
  const [deadline, setDeadline] = useState<number>(() => Date.now() + EXAM_DURATION_MS);
  const [now, setNow] = useState<number>(() => Date.now());
  const [finished, setFinished] = useState(false);

  const currentIndex = answered.length;
  const remainingMs = Math.max(0, deadline - now);

  // Horloge de l'épreuve — 1 tick/seconde, coupée à la fin.
  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [finished]);

  // Temps écoulé → l'épreuve se termine, les questions restantes comptent 0.
  useEffect(() => {
    if (!finished && remainingMs === 0) setFinished(true);
  }, [remainingMs, finished]);

  const logAttempt = useCallback(
    (result: ExerciseResult) => {
      if (!profile) return;
      const event: ExerciseAttemptEvent = {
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
      void appendEvent(event).then(() => void trySyncNow());
    },
    [profile],
  );

  const handleSubmit = useCallback(
    (result: ExerciseResult) => {
      const question = session[currentIndex];
      if (!question || finished) return;
      logAttempt(result);
      const next = [...answered, { question, result }];
      setAnswered(next);
      if (next.length >= session.length) setFinished(true);
    },
    [session, currentIndex, answered, finished, logAttempt],
  );

  const restart = useCallback(() => {
    setSession(buildExamSession());
    setAnswered([]);
    setDeadline(Date.now() + EXAM_DURATION_MS);
    setNow(Date.now());
    setFinished(false);
  }, []);

  const score = useMemo(
    () =>
      answered.reduce(
        (sum, a) => sum + (a.result?.correct ? a.question.points : 0),
        0,
      ),
    [answered],
  );

  if (!profile) return null;

  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);
  const timeLow = remainingMs < 3 * 60 * 1000;

  if (finished) {
    // Complète avec les questions non traitées (temps écoulé).
    const review: AnsweredQuestion[] = [
      ...answered,
      ...session.slice(answered.length).map((question) => ({ question, result: null })),
    ];
    return (
      <ExamResults score={score} review={review} onRestart={restart} />
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <header className="flex items-center justify-between">
        <Link
          to="/3e"
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="size-4" /> Abandonner
        </Link>
        <p
          className={
            timeLow
              ? "flex items-center gap-1.5 text-sm font-semibold tabular-nums text-danger-400"
              : "flex items-center gap-1.5 text-sm tabular-nums text-slate-300"
          }
          role="timer"
          aria-label="Temps restant"
        >
          <TimerIcon className="size-4" />
          {minutes}:{String(seconds).padStart(2, "0")}
        </p>
        <p className="text-sm tabular-nums text-slate-400">
          {currentIndex + 1} / {session.length}
        </p>
      </header>

      <ExerciseCard exercise={session[currentIndex]!.exercise} onSubmit={handleSubmit} />

      <p className="text-center text-xs text-slate-500">
        Question à {session[currentIndex]!.points === 1 ? "1 point" : "0,5 point"} — pas de
        correction avant la fin, comme au Brevet.
      </p>
    </main>
  );
}

function ExamResults({
  score,
  review,
  onRestart,
}: {
  score: number;
  review: AnsweredQuestion[];
  onRestart: () => void;
}) {
  const scoreFr = String(score).replace(".", ",");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <Link
        to="/3e"
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="size-4" /> Retour
      </Link>

      <Card>
        <CardContent className="space-y-2 p-6 text-center">
          <p className="text-sm text-slate-400">Épreuve terminée</p>
          <p className="text-5xl font-bold tabular-nums">
            {scoreFr}
            <span className="text-2xl text-slate-500"> / {EXAM_TOTAL_POINTS}</span>
          </p>
          <Button size="lg" className="mt-3 w-full" onClick={onRestart}>
            <RotateCcw /> Refaire une épreuve
          </Button>
        </CardContent>
      </Card>

      <section aria-label="Correction" className="space-y-3">
        {review.map((item, idx) => {
          const ok = item.result?.correct === true;
          return (
            <Card
              key={idx}
              className={ok ? "border-success-500/40" : "border-danger-500/40"}
            >
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center gap-2 text-sm">
                  {ok ? (
                    <CheckCircle2 className="size-4 shrink-0 text-success-400" />
                  ) : (
                    <XCircle className="size-4 shrink-0 text-danger-400" />
                  )}
                  <span className="font-medium">Question {idx + 1}</span>
                  <span className="ml-auto text-xs text-slate-500">
                    {item.result === null
                      ? "non traitée"
                      : `${String(item.question.points).replace(".", ",")} pt`}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{item.question.exercise.instruction}</p>
                <div className="overflow-x-auto rounded-md bg-slate-900 px-3 py-3">
                  <MathText latex={item.question.exercise.solutionLatex} displayMode />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </main>
  );
}
