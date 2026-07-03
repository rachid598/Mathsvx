export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}

/** Réduit une fraction et normalise le signe au numérateur (dénominateur > 0). */
export function reduceFraction(num: number, den: number): { num: number; den: number } {
  if (den === 0) throw new Error("Dénominateur nul");
  const sign = den < 0 ? -1 : 1;
  const d = gcd(num, den) || 1;
  return { num: (sign * num) / d, den: (sign * den) / d };
}

/** Formatage français d'un nombre pour LaTeX : virgule décimale, espaces
 *  fines insécables comme séparateurs de milliers (\, en LaTeX). */
export function frLatexNumber(value: number): string {
  const [intPart = "0", decPart] = Math.abs(value).toString().split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  const sign = value < 0 ? "-" : "";
  return decPart ? `${sign}${grouped}{,}${decPart}` : `${sign}${grouped}`;
}

/** Formatage français d'un nombre pour la synthèse vocale. */
export function frSpeechNumber(value: number): string {
  return value.toString().replace(".", " virgule ");
}

/** Comparaison de décimaux à tolérance relative (évite les pièges IEEE754). */
export function nearlyEqual(a: number, b: number, epsilon = 1e-9): boolean {
  return Math.abs(a - b) <= epsilon * Math.max(1, Math.abs(a), Math.abs(b));
}
