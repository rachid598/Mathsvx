import type { Rng } from "@/lib/rng";
import type { NumericKind } from "@/components/NumericInput";

/**
 * Contrat des générateurs d'automatismes.
 *
 * Un générateur est une fonction PURE (Rng en entrée, exercice en sortie) :
 * le couple (exoId, seed) suffit à re-générer exactement la même question —
 * c'est ce que le log d'événements enregistre. Cela rend les générateurs
 * testables unitairement et les erreurs d'élèves auditables a posteriori.
 */

/** Un champ de réponse à saisir (certains exercices en ont deux,
 *  ex : mantisse + exposant pour l'écriture scientifique). */
export interface AnswerField {
  key: string;
  /** Libellé court affiché au-dessus du champ (ex: "Exposant n"). */
  label: string;
  /** Pilote le inputmode : "integer" → numeric ; "relative"/"decimal" → decimal. */
  kind: NumericKind;
  /** LaTeX optionnel affiché devant le champ (ex: "n ="). */
  prefixLatex?: string;
}

export interface GeneratedExercise {
  exoId: string;
  seed: string;
  /** Énoncé en LaTeX, rendu par KaTeX. */
  statementLatex: string;
  /** Consigne courte en français au-dessus de la formule. */
  instruction: string;
  /** Version orale complète de l'énoncé pour la Web Speech API. */
  statementSpeech: string;
  fields: AnswerField[];
  /** Réponses canoniques par clé de champ — sérialisées dans le log. */
  expected: Record<string, string>;
  /** Corrigé en LaTeX affiché après validation. */
  solutionLatex: string;
  /** Valide les saisies brutes de l'élève (virgules françaises acceptées). */
  check: (answers: Record<string, string>) => boolean;
}

export interface ExerciseGenerator {
  /** Identifiant stable, préfixé par le niveau : "3e.ecriture-scientifique". */
  exoId: string;
  /** Nom affiché dans l'UI. */
  title: string;
  /** Compétence du référentiel DNB couverte. */
  skill: string;
  generate: (rng: Rng, seed: string) => GeneratedExercise;
}
