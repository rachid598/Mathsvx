/**
 * Générateur de pseudonymes anonymes façon "Mathematician_Fox_42".
 *
 * 18 × 24 × 90 ≈ 38 880 combinaisons : largement assez pour qu'une classe
 * de 30 élèves n'ait pas de collision en pratique, tout en restant
 * prononçable ("c'est qui Curious_Panda_17 ?" se gère à l'oral). En cas de
 * collision dans une même classe, l'élève peut re-tirer un pseudo d'un tap
 * pendant l'onboarding.
 */

const ADJECTIVES = [
  "Mathematician",
  "Curious",
  "Brave",
  "Clever",
  "Swift",
  "Mighty",
  "Logical",
  "Radical",
  "Prime",
  "Golden",
  "Quantum",
  "Cosmic",
  "Rational",
  "Infinite",
  "Decimal",
  "Algebraic",
  "Geometric",
  "Binary",
] as const;

const ANIMALS = [
  "Fox",
  "Panda",
  "Otter",
  "Falcon",
  "Tiger",
  "Dolphin",
  "Owl",
  "Lynx",
  "Wolf",
  "Koala",
  "Eagle",
  "Rabbit",
  "Turtle",
  "Gecko",
  "Raven",
  "Bison",
  "Heron",
  "Marmot",
  "Puffin",
  "Badger",
  "Ibex",
  "Orca",
  "Swan",
  "Moose",
] as const;

function randomIndex(bound: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0]! % bound;
}

export function generatePseudonym(): string {
  const adjective = ADJECTIVES[randomIndex(ADJECTIVES.length)]!;
  const animal = ANIMALS[randomIndex(ANIMALS.length)]!;
  const number = randomIndex(90) + 10; // 10..99
  return `${adjective}_${animal}_${number}`;
}
