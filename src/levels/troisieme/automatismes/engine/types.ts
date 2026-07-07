import type { Rng } from "@/lib/rng";
import type { NumericKind } from "@/components/NumericInput";

/**
 * Contrat des générateurs d'automatismes.
 *
 * Un générateur est une fonction PURE (Rng en entrée, exercice en sortie) :
 * le couple (exoId, seed) suffit à re-générer exactement la même question —
 * c'est ce que le log d'événements enregistre. Cela rend les générateurs
 * testables unitairement et les erreurs d'élèves auditables a posteriori.
 *
 * Deux modes de réponse, comme dans l'épreuve réelle (cf.
 * docs/recherche-automatismes-dnb-2026.md) :
 *  - "input" : saisie libre sur pavé numérique (1 ou 2 champs) ;
 *  - "qcm"   : 4 propositions, une seule exacte — la réponse est l'index
 *              du choix, sérialisée sous la clé "choice".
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

export type AnswerMode = "input" | "qcm";

export interface GeneratedExercise {
  exoId: string;
  seed: string;
  /** Énoncé en LaTeX, rendu par KaTeX. Peut être vide si l'énoncé tient
   *  entièrement dans `instruction` (questions rédigées). */
  statementLatex: string;
  /** Consigne / énoncé en français au-dessus de la formule. */
  instruction: string;
  /** Version orale complète de l'énoncé pour la Web Speech API. */
  statementSpeech: string;
  answerMode: AnswerMode;
  /** Champs de saisie — vide en mode "qcm". */
  fields: AnswerField[];
  /** Propositions LaTeX (exactement 4) — vide en mode "input". */
  choices: string[];
  /** Réponses canoniques par clé de champ (mode qcm : { choice: "2" }). */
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
  /** Barème en épreuve blanche (l'épreuve réelle panache 0,5 et 1 point). */
  points: 0.5 | 1;
  /** false = typologie hors sujets réels 2026 (entraînement libre seulement). */
  examEligible: boolean;
  generate: (rng: Rng, seed: string) => GeneratedExercise;
}
