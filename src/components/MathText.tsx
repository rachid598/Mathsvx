import { useMemo } from "react";
import katex from "katex";
import { cn } from "@/lib/utils";

interface MathTextProps {
  /** Expression LaTeX (sans délimiteurs $). */
  latex: string;
  /** Version orale de l'expression, pour aria-label et Web Speech. */
  speech?: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Rendu mathématique par KaTeX — synchrone et ~10× plus rapide que MathJax,
 * sans aucun aller-retour réseau : le CSS et les polices sont bundlés puis
 * précachés par le service worker. `throwOnError: false` garantit qu'un
 * LaTeX malformé dégrade en texte rouge au lieu de faire tomber la question.
 */
export function MathText({ latex, speech, displayMode = false, className }: MathTextProps) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        throwOnError: false,
        displayMode,
        output: "htmlAndMathml", // le MathML est lu par les lecteurs d'écran
        strict: false,
      }),
    [latex, displayMode],
  );

  return (
    <span
      className={cn(displayMode && "block text-center", className)}
      {...(speech ? { "aria-label": speech } : {})}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
