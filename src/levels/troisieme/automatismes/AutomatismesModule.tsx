import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MathText } from "@/components/MathText";
import { getDb } from "@/core/store/db";
import { makeAttempt } from "./attempt";
import { appendEvent, getAggregatedStats } from "@/core/store/eventLog";
import { trySyncNow } from "@/core/sync/syncEngine";
import { useProfileStore } from "@/state/useProfileStore";
import type { AggregatedStats } from "@/core/types/events";
import { buildSession, GENERATORS_3E } from "./engine/registry";
import { ExerciseCard, type ExerciseResult } from "./components/ExerciseCard";
import type { GeneratedExercise } from "./engine/types";

const SESSION_LENGTH = 10;

type Phase =
  | { name: "question"; index: number; session: GeneratedExercise[]; score: number }
  | {
      name: "feedback";
      index: number;
      session: GeneratedExercise[];
      score: number;
      lastResult: ExerciseResult;
    }
  | { name: "summary"; score: number; total: number };

/** Le bilan personnel couvre toutes les classes du profil. */
export function AutomatismesModule() {
  const profile = useProfileStore((s) => s.profile);
  const [phase, setPhase] = useState<Phase | null>(null);
  const [stats, setStats] = useState<AggregatedStats | null>(null);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const restart = useCallback(async () => {
    if (!profile) return;
    const previous = await (await getDb()).get("rotations", profile.studentId);
    setPhase({ name: "question", index: 0, session: buildSession(SESSION_LENGTH, previous), score: 0 });
  }, [profile]);

  useEffect(() => { void restart(); }, [restart]);
  useEffect(() => {
    if (profile && phase?.name === "summary") void getAggregatedStats(profile.studentId).then(setStats);
  }, [profile, phase?.name]);

  const handleSubmit = useCallback(
    async (result: ExerciseResult) => {
      if (phase?.name !== "question" || !profile || busy.current) return;
      busy.current = true;
      const completed = phase.index + 1 === phase.session.length;
      try {
        await appendEvent(makeAttempt(profile, result),
          completed ? phase.session.map((q) => q.exoId) : undefined);
        setError(false);
        void trySyncNow();
      } catch {
        setError(true);
        return;
      } finally {
        busy.current = false;
      }
      setPhase({
        name: "feedback",
        index: phase.index,
        session: phase.session,
        score: phase.score + (result.correct ? 1 : 0),
        lastResult: result,
      });
    },
    [phase, profile],
  );

  const next = useCallback(() => {
    if (phase?.name !== "feedback") return;
    const nextIndex = phase.index + 1;
    if (nextIndex >= phase.session.length) {
      setPhase({ name: "summary", score: phase.score, total: phase.session.length });
    } else {
      setPhase({
        name: "question",
        index: nextIndex,
        session: phase.session,
        score: phase.score,
      });
    }
  }, [phase]);

  if (!profile || !phase) return null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <header className="flex items-center justify-between">
        <Link
          to="/3e"
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="size-4" /> Retour
        </Link>
        {phase.name !== "summary" && (
          <p className="text-sm tabular-nums text-slate-400">
            Question {phase.index + 1} / {phase.session.length}
          </p>
        )}
      </header>

      {error && <p role="alert">Sauvegarde impossible. Vérifie l’espace disponible et réessaie.</p>}
      {phase.name === "question" && (
        <ExerciseCard exercise={phase.session[phase.index]!} onSubmit={handleSubmit} />
      )}

      {phase.name === "feedback" && (
        <FeedbackCard result={phase.lastResult} onNext={next} />
      )}

      {phase.name === "summary" && (
        <SummaryCard
          score={phase.score}
          total={phase.total}
          stats={stats}
          onRestart={restart}
        />
      )}
    </main>
  );
}

export function FeedbackCard({ result, onNext, last }: {
  result: ExerciseResult; onNext: () => void; last?: boolean;
}) {
  return (
    <Card
      className={
        result.correct ? "border-success-500/50" : "border-danger-500/50"
      }
    >
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center gap-2">
          {result.correct ? (
            <>
              <CheckCircle2 className="size-6 text-success-400" />
              <p className="text-lg font-semibold text-success-400">Bien joué !</p>
            </>
          ) : (
            <>
              <XCircle className="size-6 text-danger-400" />
              <p className="text-lg font-semibold text-danger-400">Pas tout à fait…</p>
            </>
          )}
          <p className="ml-auto text-xs tabular-nums text-slate-500">
            {(result.durationMs / 1000).toFixed(1)} s
          </p>
        </div>

        <div className="rounded-md bg-slate-900 px-4 py-5">
          <MathText latex={result.exercise.solutionLatex} displayMode />
        </div>

        <Button size="lg" className="w-full" onClick={onNext} autoFocus>
          {last ? "Voir mon bilan" : "Question suivante"}
        </Button>
      </CardContent>
    </Card>
  );
}

function SummaryCard({
  score,
  total,
  stats,
  onRestart,
}: {
  score: number;
  total: number;
  stats: AggregatedStats | null;
  onRestart: () => void;
}) {
  return (
    <Card>
      <CardContent className="space-y-6 p-6 text-center">
        <div>
          <p className="text-sm text-slate-400">Session terminée</p>
          <p className="mt-1 text-5xl font-bold tabular-nums">
            {score}
            <span className="text-2xl text-slate-500"> / {total}</span>
          </p>
        </div>

        {stats && stats.totalAttempts > 0 && (
          <div className="space-y-2 text-left">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Ta progression (depuis le début)
            </p>
            {GENERATORS_3E.map((g) => {
              const bucket = stats.byExoId[g.exoId];
              if (!bucket) return null;
              const rate = Math.round((bucket.success / bucket.attempts) * 100);
              return (
                <div key={g.exoId} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-slate-300">{g.title}</span>
                  <div
                    className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800"
                    role="img"
                    aria-label={`${rate}% de réussite`}
                  >
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs tabular-nums text-slate-400">
                    {rate}%
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <Button asChild size="lg" className="w-full px-3">
          <Link to="/3e/defi">Mon défi en 6 questions</Link>
        </Button>
        <Button size="lg" variant="outline" className="w-full" onClick={onRestart}>
          <RotateCcw /> Nouvelle session
        </Button>
      </CardContent>
    </Card>
  );
}
