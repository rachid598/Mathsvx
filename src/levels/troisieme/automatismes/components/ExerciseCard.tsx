import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MathText } from "@/components/MathText";
import { NumericInput, numericError } from "@/components/NumericInput";
import { speak } from "@/core/speech/speak";
import { useSettingsStore } from "@/state/useSettingsStore";
import type { GeneratedExercise } from "../engine/types";

export interface ExerciseResult {
  exercise: GeneratedExercise;
  answers: Record<string, string>;
  correct: boolean;
  durationMs: number;
}

interface ExerciseCardProps {
  exercise: GeneratedExercise;
  onSubmit: (result: ExerciseResult) => void;
}

const QCM_LABELS = ["A", "B", "C", "D"] as const;

/**
 * Une question flash : énoncé KaTeX, chronométrage transparent (les
 * automatismes du DNB sont une épreuve de rapidité — la durée part dans le
 * log d'événements), et deux modes de réponse comme à l'épreuve réelle :
 * saisie libre à inputmode strict, ou QCM à 4 propositions.
 */
export function ExerciseCard({ exercise, onSubmit }: ExerciseCardProps) {
  const speechEnabled = useSettingsStore((s) => s.settings.speechSynthesisEnabled);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const startedAtRef = useRef<number>(performance.now());
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Nouvelle question → chrono remis à zéro, réponses vidées, focus saisie.
  useEffect(() => {
    startedAtRef.current = performance.now();
    setAnswers({});
    setSelectedChoice(null);
    if (exercise.answerMode === "input") firstFieldRef.current?.focus();
  }, [exercise]);

  const isQcm = exercise.answerMode === "qcm";

  const canSubmit = isQcm
    ? selectedChoice !== null
    : exercise.fields.every((f) => {
        const v = (answers[f.key] ?? "").trim();
        return numericError(v, f.kind, f.key) === null;
      });

  const submit = () => {
    if (!canSubmit) return;
    const finalAnswers = isQcm ? { choice: String(selectedChoice) } : answers;
    onSubmit({
      exercise,
      answers: finalAnswers,
      correct: exercise.check(finalAnswers),
      durationMs: Math.round(performance.now() - startedAtRef.current),
    });
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <p className="text-sm font-medium text-slate-300">{exercise.instruction}</p>
        {speechEnabled && (
          <button
            type="button"
            onClick={() => speak(exercise.statementSpeech)}
            aria-label="Écouter l'énoncé"
            className="shrink-0 rounded-md p-2 text-brand-400 hover:bg-slate-800"
          >
            <Volume2 className="size-5" />
          </button>
        )}
      </CardHeader>

      <CardContent className="space-y-5">
        {exercise.statementLatex !== "" && (
          <div className="rounded-md bg-slate-900 px-4 py-6">
            <MathText
              latex={exercise.statementLatex}
              speech={exercise.statementSpeech}
              displayMode
              className="text-xl"
            />
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          {isQcm ? (
            <div role="radiogroup" aria-label="Propositions" className="grid grid-cols-1 gap-2">
              {exercise.choices.map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selectedChoice === idx}
                  onClick={() => setSelectedChoice(idx)}
                  className={
                    selectedChoice === idx
                      ? "flex min-h-12 items-center gap-3 rounded-md border border-brand-500 bg-brand-500/15 px-4 py-2 text-left"
                      : "flex min-h-12 items-center gap-3 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-left hover:border-slate-500"
                  }
                >
                  <span
                    className={
                      selectedChoice === idx
                        ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
                        : "flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-400"
                    }
                  >
                    {QCM_LABELS[idx]}
                  </span>
                  <MathText latex={choice} className="text-lg" />
                </button>
              ))}
            </div>
          ) : (
            exercise.fields.map((field, idx) => {
              const value = answers[field.key] ?? "";
              const error = value && !/^[-−]$/.test(value)
                ? numericError(value, field.kind, field.key)
                : null;
              return (
                <div key={field.key} className="space-y-1.5">
                  <label
                    htmlFor={`field-${field.key}`}
                    className="text-xs font-medium text-slate-400"
                  >
                    {field.label}
                  </label>
                  <div className="flex items-center gap-3">
                    {field.prefixLatex && (
                      <MathText latex={field.prefixLatex} className="shrink-0 text-slate-300" />
                    )}
                    <NumericInput
                      id={`field-${field.key}`}
                      ref={idx === 0 ? firstFieldRef : undefined}
                      kind={field.kind}
                      value={value}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "error-" + field.key : undefined}
                      onValueChange={(v) => setAnswers((a) => ({ ...a, [field.key]: v }))}
                      placeholder="…"
                    />
                  </div>
                  {error && (
                    <p id={"error-" + field.key} role="status" className="text-sm text-danger-400">
                      {error}
                    </p>
                  )}
                </div>
              );
            })
          )}

          <Button type="submit" size="lg" className="w-full" disabled={!canSubmit}>
            Valider
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
