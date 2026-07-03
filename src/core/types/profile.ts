export type SchoolLevel = "6e" | "5e" | "4e" | "3e";

export const SCHOOL_LEVELS: readonly SchoolLevel[] = ["6e", "5e", "4e", "3e"];

/**
 * L'UNIQUE identité que MathsVX stocke ou transmet.
 *
 * Conformité RGPD / Éducation nationale : `studentId` est un UUID généré
 * localement au premier lancement, `pseudonym` un alias aléatoire du type
 * "Mathematician_Fox_42". Aucun nom, prénom, email, ni fournisseur d'auth.
 * Le suivi enseignant repose exclusivement sur le couple
 * (classCode, pseudonym) — aucune DCP ne transite vers le cloud.
 */
export interface AnonymousProfile {
  /** UUID v4 généré sur l'appareil. Jamais relié à une identité réelle. */
  studentId: string;
  /** Alias aléatoire affiché à l'élève et au professeur. */
  pseudonym: string;
  /** Code classe scanné via QR code / deep link (ex: "3EME2-2026"), ou null. */
  classCode: string | null;
  level: SchoolLevel;
  /** ISO 8601 — date de création du profil local. */
  createdAt: string;
}

export interface AccessibilitySettings {
  /** Bascule la police adaptée dyslexie sur tout le document. */
  dyslexicFont: boolean;
  /** Active le bouton de lecture audio des énoncés (Web Speech API). */
  speechSynthesisEnabled: boolean;
  highContrast: boolean;
}

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  dyslexicFont: false,
  speechSynthesisEnabled: true,
  highContrast: false,
};
