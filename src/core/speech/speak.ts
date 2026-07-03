/**
 * Lecture audio des énoncés via l'API native Web Speech.
 *
 * Zéro fichier audio à télécharger ni à mettre en cache : la synthèse est
 * embarquée dans l'OS, donc disponible hors-ligne sur la quasi-totalité
 * des smartphones (les voix françaises sont préinstallées sur iOS et
 * Android). Chaque générateur d'exercice fournit un `statementSpeech`
 * distinct du LaTeX — on lit "trois quarts", pas "\frac{3}{4}".
 */

export function isSpeechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string): void {
  if (!isSpeechAvailable()) return;

  // Coupe une éventuelle lecture en cours : un élève qui enchaîne les
  // questions ne doit pas empiler les énoncés.
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 0.95;

  const frVoice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.startsWith("fr"));
  if (frVoice) utterance.voice = frVoice;

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (isSpeechAvailable()) window.speechSynthesis.cancel();
}
