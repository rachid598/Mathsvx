/**
 * Deep linking classe via QR code.
 *
 * Le professeur projette un QR code pointant vers
 * `https://app.example/?classe=3EME2-2026`. Au chargement, on intercepte le
 * paramètre, on le valide, puis on le retire de l'URL (replaceState) pour
 * qu'il ne traîne ni dans l'historique ni dans un partage d'URL. Le code
 * est ensuite rangé dans le store local — c'est la SEULE donnée de
 * rattachement qui existera jamais entre un élève et sa classe.
 */

const CLASS_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,22}[A-Z0-9]$/;

export function normalizeClassCode(raw: string): string | null {
  const candidate = raw.trim().toUpperCase();
  return CLASS_CODE_PATTERN.test(candidate) ? candidate : null;
}

export interface DeepLinkResult {
  classCode: string | null;
  /** true si un paramètre ?classe= valide vient d'être intercepté — l'app
   *  doit alors pousser l'écran "Ajouter à l'écran d'accueil". */
  cameFromClassLink: boolean;
}

export function consumeDeepLink(): DeepLinkResult {
  if (typeof window === "undefined") {
    return { classCode: null, cameFromClassLink: false };
  }

  const url = new URL(window.location.href);
  const raw = url.searchParams.get("classe");
  if (raw === null) {
    return { classCode: null, cameFromClassLink: false };
  }

  url.searchParams.delete("classe");
  window.history.replaceState(null, "", url.pathname + url.search + url.hash);

  const classCode = normalizeClassCode(raw);
  return { classCode, cameFromClassLink: classCode !== null };
}
