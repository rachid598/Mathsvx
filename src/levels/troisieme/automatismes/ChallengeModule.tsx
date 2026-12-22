import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RotateCcw, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDb } from "@/core/store/db";
import { forStudent, getAllEvents } from "@/core/store/eventLog";
import { useProfileStore } from "@/state/useProfileStore";
import { uuid } from "@/lib/uuid";
import { classKey } from "./attempt";
import { FeedbackCard } from "./AutomatismesModule";
import { ExerciseCard, type ExerciseResult } from "./components/ExerciseCard";
import { buildChallenge, type ChallengeQuestion } from "./engine/challenge";
import { GENERATORS_3E } from "./engine/registry";

const labels = {
  replay: "Je reprends une erreur",
  practice: "Je m’échauffe",
  variant: "Je réutilise la méthode",
  discovery: "Je découvre",
};
const title = (id: string) => GENERATORS_3E.find((g) => g.exoId === id)?.title;

export function ChallengeModule() {
  const profile = useProfileStore((s) => s.profile);
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([]);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const start = useCallback(async () => {
    if (!profile) return;
    try {
      const db = await getDb();
      const [events, attempts, exam] = await Promise.all([
        getAllEvents(), db.getAllFromIndex("challenges", "by-student", profile.studentId),
        db.get("exams", classKey(profile)),
      ]);
      const history = [
        ...forStudent(events, profile.studentId, profile.classCode),
        ...attempts.filter((a) => a.classCode === profile.classCode),
      ];
      // Les corrections de l'épreuve blanche attendent la fin du chronomètre.
      const active = exam && exam.deadline > Date.now() && exam.results.length < exam.questions.length;
      setQuestions(buildChallenge(history.filter((q) => !active ||
        !exam.questions.some((ref) => ref.exoId === q.exoId && ref.seed === q.seed))));
      setResults([]);
      setIndex(0);
      setError(false);
    } catch {
      setError(true);
    }
  }, [profile]);
  useEffect(() => { void start(); }, [start]);

  const current = questions[index];
  const feedback = results[index];
  async function submit(result: ExerciseResult) {
    if (!profile || !current || feedback || busy.current) return;
    busy.current = true;
    try {
      const db = await getDb();
      await db.add("challenges", {
        id: uuid(), studentId: profile.studentId, classCode: profile.classCode,
        exoId: current.exercise.exoId, seed: current.exercise.seed, step: current.step,
        status: result.correct ? "success" : "fail", createdAt: new Date().toISOString(),
      });
      setResults((past) => [...past, result]);
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }

  const replays = questions.slice(0, 2).filter((q) => q.step === "replay").length;
  const missed = [...new Set(results.filter((r) => !r.correct).map((r) => title(r.exercise.exoId)))];
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <Link to="/3e" className="flex items-center gap-1 text-sm text-slate-300">
        <ArrowLeft className="size-4" /> Retour
      </Link>
      <header className="space-y-3">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <Target className="size-6 shrink-0 text-brand-400" /> Mon défi en 6 questions
        </h1>
        <div className="flex gap-1.5" aria-hidden="true">
          {questions.map((_, i) => <span key={i} className={"h-1.5 flex-1 rounded-full " +
            (results[i] ? results[i]!.correct ? "bg-success-500" : "bg-danger-500"
              : i === index ? "bg-brand-400" : "bg-slate-700")} />)}
        </div>
      </header>
      {error && <p role="alert">Stockage indisponible. Vérifie l’espace libre et réessaie.</p>}
      {current ? <>
        <div aria-live="polite">
          <div className="flex justify-between gap-2 text-sm font-medium text-brand-400">
            <span>{labels[current.step]}</span>
            <span className="shrink-0">{index + 1} / 6</span>
          </div>
          <p className="mt-1 text-sm text-slate-300">{title(current.exercise.exoId)}</p>
        </div>
        {feedback
          ? <FeedbackCard result={feedback} last={index === 5} onNext={() => setIndex(index + 1)} />
          : <ExerciseCard exercise={current.exercise} onSubmit={submit} />}
        <p className="text-center text-xs text-slate-400">
          Ce défi a son propre score. Il ne modifie pas le bilan de classe.
        </p>
      </> : results.length === 6 ? (
        <Card>
          <CardContent className="space-y-5 p-5">
            <h2 className="text-center text-sm text-slate-300">Défi terminé</h2>
            <p className="text-center text-5xl font-bold">
              {results.filter((r) => r.correct).length}<span className="text-2xl text-slate-400"> / 6</span>
            </p>
            <div className="space-y-3">
              {[replays === 2 ? "Reprises" : replays ? "Reprise et échauffement" : "Échauffement",
                "Variantes", "Découvertes"].map((label, i) => (
                <div key={label} className="flex justify-between gap-2 text-sm">
                  <span>{label}</span>
                  <strong>{results.slice(i * 2, i * 2 + 2).filter((r) => r.correct).length} / 2</strong>
                </div>
              ))}
            </div>
            {missed.length ? <div className="rounded-lg bg-slate-900 p-3 text-sm">
              <h3 className="mb-1 font-semibold text-brand-400">À retravailler</h3>
              <ul>{missed.map((topic) => <li key={topic}>{topic}</li>)}</ul>
            </div> : <p className="text-center text-success-400">Bravo, les six réponses sont justes !</p>}
            <Button className="w-full" size="lg" onClick={start}>
              <RotateCcw /> Nouveau défi
            </Button>
          </CardContent>
        </Card>
      ) : error ? <Button onClick={start}>Réessayer</Button> : <p role="status">Préparation du défi…</p>}
    </main>
  );
}
