import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, RotateCcw, TimerIcon, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MathText } from "@/components/MathText";
import { classKey } from "./attempt";
import { openExam, answerExam, restoreExam, closeExam } from "./examStore";
import { trySyncNow } from "@/core/sync/syncEngine";
import { useProfileStore } from "@/state/useProfileStore";
import type { ExamState } from "@/core/types/activity";
import {
  EXAM_TOTAL_POINTS,
  type ExamQuestion,
} from "./engine/registry";
import { ExerciseCard, type ExerciseResult } from "./components/ExerciseCard";

interface AnsweredQuestion {
  question: ExamQuestion;
  result: ExerciseResult | null; // null = non répondue (temps écoulé)
}

export function ExamModule() {
  const profile = useProfileStore((s) => s.profile);
  const navigate = useNavigate();
  const key = profile && classKey(profile);
  const [state, setState] = useState<ExamState | null>(null);
  const [resumed, setResumed] = useState(false);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now);
  const busy = useRef(false);

  useEffect(() => {
    if (!key) return;
    let active = true;
    void openExam(key).then((opened) => {
      if (!active) return;
      setState(opened.state);
      setResumed(opened.resumed);
      setNow(Date.now());
    }).catch(() => setError(true));
    return () => { active = false; };
  }, [key]);

  const session = useMemo(() => state && restoreExam(state), [state]);
  const currentIndex = state?.results.length ?? 0;
  const remainingMs = Math.max(0, (state?.deadline ?? 0) - now);
  const finished = remainingMs === 0 || currentIndex === session?.length;
  useEffect(() => {
    if (finished) return;
    const update = () => setNow(Date.now());
    const id = setInterval(update, 500);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, [finished]);

  const handleSubmit = async (result: ExerciseResult) => {
    if (busy.current || !state || !profile || finished) return;
    busy.current = true;
    try {
      const updated = await answerExam(profile, state, result);
      if (!updated) return navigate("/3e", { replace: true });
      setState(updated);
      setResumed(false);
      setNow(Date.now());
      void trySyncNow();
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  };

  const leave = async (restart = false) => {
    if (!state || !key || busy.current) return;
    busy.current = true;
    try {
      await closeExam(key, state.id);
      if (!restart) return navigate("/3e", { replace: true });
      const opened = await openExam(key);
      setState(opened.state);
      setResumed(opened.resumed);
      setNow(Date.now());
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  };

  if (error || (state && !session)) {
    return <main className="mx-auto max-w-md space-y-4 p-5">
      <p role="alert">Impossible de charger ou d’enregistrer l’épreuve. Vérifie le stockage de cet appareil.</p>
      <Button onClick={() => location.reload()}>Réessayer</Button>
      <Button variant="outline" onClick={() => navigate("/3e")}>Retour</Button>
    </main>;
  }
  if (!state || !session) return null;
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);
  const timeLow = remainingMs < 3 * 60 * 1000;

  if (finished) {
    const review = session.map((question, i) => {
      const saved = state.results[i];
      return { question, result: saved ? { ...saved, exercise: question.exercise } : null };
    });
    const score = review.reduce((sum, item) =>
      sum + (item.result?.correct ? item.question.points : 0), 0);
    return <ExamResults score={score} review={review}
      onRestart={() => void leave(true)} onReturn={() => void leave()} />;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <header className="flex items-center justify-between">
        <button type="button" className="flex items-center gap-1 text-sm text-slate-300"
          onClick={() => {
            if (window.confirm("Abandonner cette épreuve ? Les réponses validées resteront dans ton historique."))
              void leave();
          }}>
          <ArrowLeft className="size-4" /> Abandonner
        </button>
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

      {resumed && <p role="status" className="text-sm text-brand-400">
        Épreuve reprise. Le chronomètre a continué pendant ton absence.
      </p>}
      <ExerciseCard key={state.id + currentIndex} exercise={session[currentIndex]!.exercise} onSubmit={handleSubmit} />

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
  onReturn,
}: {
  score: number;
  review: AnsweredQuestion[];
  onRestart: () => void;
  onReturn: () => void;
}) {
  const scoreFr = String(score).replace(".", ",");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <button onClick={onReturn} className="flex items-center gap-1.5 text-sm text-slate-300">
        <ArrowLeft className="size-4" /> Retour
      </button>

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
