import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MathText } from "@/components/MathText";
import { NumericInput } from "@/components/NumericInput";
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

/**
 * Une question flash : énoncé KaTeX, champs numériques à inputmode strict,
 * chronométrage transparent (les automatismes du DNB sont une épreuve de
 * rapidité — la durée part dans le log d'événements).
 */
export function ExerciseCard({ exercise, onSubmit }: ExerciseCardProps) {
  const speechEnabled = useSettingsStore((s) => s.settings.speechSynthesisEnabled);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const startedAtRef = useRef<number>(performance.now());
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Nouvelle question → chrono remis à zéro, champs vidés, focus saisie.
  useEffect(() => {
    startedAtRef.current = performance.now();
    setAnswers({});
    firstFieldRef.current?.focus();
  }, [exercise]);

  const allFilled = exercise.fields.every((f) => {
    const v = (answers[f.key] ?? "").trim();
    return v !== "" && v !== "-";
  });

  const submit = () => {
    if (!allFilled) return;
    onSubmit({
      exercise,
      answers,
      correct: exercise.check(answers),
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
        <div className="rounded-md bg-slate-900 px-4 py-6">
          <MathText
            latex={exercise.statementLatex}
            speech={exercise.statementSpeech}
            displayMode
            className="text-xl"
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          {exercise.fields.map((field, idx) => (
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
                  value={answers[field.key] ?? ""}
                  onValueChange={(v) => setAnswers((a) => ({ ...a, [field.key]: v }))}
                  placeholder="…"
                />
              </div>
            </div>
          ))}

          <Button type="submit" size="lg" className="w-full" disabled={!allFilled}>
            Valider
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
