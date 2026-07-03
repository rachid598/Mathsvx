/**
 * Schéma Event Sourcing de MathsVX — le contrat central du moteur local-first.
 *
 * RÈGLE ABSOLUE : on n'écrase jamais un score (`score = 15` est interdit).
 * Chaque tentative d'exercice est UN événement immuable ajouté en fin de
 * log (append-only). Le score courant est toujours une valeur *dérivée* par
 * un reducer pur (voir core/store/eventLog.ts#reduceStats), que le serveur
 * exécute à l'identique de son côté.
 *
 * C'est ce qui rend la synchronisation en arrière-plan idempotente :
 * l'`id` de l'événement sert de clé d'idempotence. Un batch rejoué deux
 * fois par la Background Sync API (Wi-Fi qui flanche au milieu d'un envoi,
 * double livraison, retry du service worker) produit exactement le même
 * état côté serveur — impossible de corrompre un total.
 */

export type ExerciseStatus = "success" | "fail";

export interface ExerciseAttemptEvent {
  /** UUID généré côté client. Sert de clé d'idempotence pour la sync ET le reducer. */
  id: string;
  type: "exercise_attempt";
  /** UUID anonyme du profil local — jamais une identité réelle. */
  studentId: string;
  /** Code classe (ex: "3EME2-2026") ou null si l'élève s'entraîne seul. */
  classCode: string | null;
  /** Identifiant du générateur, ex: "3e.ecriture-scientifique". */
  exoId: string;
  /** Seed PRNG : permet de re-générer exactement la question vue par l'élève. */
  seed: string;
  status: ExerciseStatus;
  /** Réponse saisie, sérialisée (audit pédagogique : quelles erreurs types ?). */
  answerGiven: string;
  /** Réponse canonique attendue, sérialisée. */
  expectedAnswer: string;
  /** Temps de réponse en millisecondes (les automatismes sont chronométrés). */
  durationMs: number;
  /** ISO 8601, figé à la création. Ne mute JAMAIS. */
  createdAt: string;
  /**
   * ISO 8601 une fois l'événement acquitté par le backend, null tant qu'il
   * est en attente. Seul champ que le moteur de sync a le droit de tamponner
   * — le payload métier reste immuable.
   */
  syncedAt: string | null;
}

/** Union discriminée — prête à accueillir d'autres types d'événements
 *  (session_started, badge_earned…) sans migration destructive. */
export type AppEvent = ExerciseAttemptEvent;

/** Vue matérialisée dérivée du log — jamais persistée comme source de vérité. */
export interface AggregatedStats {
  totalAttempts: number;
  totalSuccess: number;
  byExoId: Record<string, { attempts: number; success: number }>;
}

export function createEmptyStats(): AggregatedStats {
  return { totalAttempts: 0, totalSuccess: 0, byExoId: {} };
}

/** Contrat du batch POSTé vers le backend par le moteur de sync. */
export interface SyncBatchPayload {
  events: AppEvent[];
}
