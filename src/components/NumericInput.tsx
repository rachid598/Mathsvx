import * as React from "react";
import { cn } from "@/lib/utils";

export type NumericKind = "integer" | "relative" | "decimal";

interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "inputMode" | "onChange" | "value"
  > {
  kind: NumericKind;
  value: string;
  onValueChange: (value: string) => void;
}

/**
 * Champ de saisie numérique "terrain" pour smartphones en classe.
 *
 * Règles NON NÉGOCIABLES (spec ergonomie mobile) :
 *  - `type="text"` — jamais type="number" : pas de flèches d'incrémentation
 *    natives, pas de comportements de scroll-qui-change-la-valeur, pas de
 *    valeur silencieusement vidée par le navigateur sur entrée invalide.
 *  - `inputmode="numeric"` pour les entiers → pavé 0-9 pur.
 *  - `inputmode="decimal"` pour les décimaux → pavé avec
 *    séparateur. Le signe est saisi via le bouton ± accolé (les pavés
 *    iOS/Android n'exposent pas toujours la touche moins).
 *
 * Ne jamais transformer une réponse invalide en un autre nombre.
 */
export const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  ({ kind, value, onValueChange, className, ...props }, ref) => {
    const allowNegative = kind !== "integer";
    const inputMode = kind === "decimal" ? "decimal" : "numeric";

    const toggleSign = () => {
      if (/^[-−]/.test(value)) onValueChange(value.slice(1));
      else onValueChange(value === "" ? "-" : `-${value}`);
    };

    return (
      <div className="flex items-stretch gap-1.5">
        {allowNegative && (
          <button
            type="button"
            onClick={toggleSign}
            aria-label="Changer le signe"
            className="w-11 shrink-0 rounded-md border border-slate-700 text-lg font-semibold text-slate-300 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            ±
          </button>
        )}
        <input
          ref={ref}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          className={cn(
            "h-12 min-w-0 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-center text-xl font-semibold tabular-nums text-slate-50 placeholder:text-slate-600 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
NumericInput.displayName = "NumericInput";

/** Parse une saisie française ("12,5" ou "12.5") en nombre, ou null. */
export function parseNumericInput(value: string): number | null {
  const normalized = value.trim().replace("−", "-").replace(",", ".");
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function numericError(raw: string, kind: NumericKind, key: string): string | null {
  const value = raw.trim().replace("−", "-");
  const parsed = parseNumericInput(value);
  if (key === "den" && (!/^\d+$/.test(value) || !parsed || !Number.isSafeInteger(parsed))) {
    return "Le dénominateur doit être un entier strictement positif.";
  }
  if (kind === "integer" && (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed))) {
    return "Saisis un entier positif ou nul, sans virgule.";
  }
  if (kind === "relative" && (!/^-?\d+$/.test(value) || !Number.isSafeInteger(parsed))) {
    return "Saisis un entier, sans virgule. Le signe moins est autorisé.";
  }
  return parsed === null ? "Saisis un nombre, par exemple 2,5." : null;
}
