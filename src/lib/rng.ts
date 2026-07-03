/**
 * PRNG déterministe seedé par chaîne (xmur3 + mulberry32).
 *
 * Chaque exercice généré embarque sa `seed` dans le log d'événements : un
 * enseignant (ou un test) peut re-générer *exactement* la question qu'un
 * élève a vue, à partir du seul couple (exoId, seed). C'est aussi ce qui
 * rend les générateurs testables unitairement.
 */

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  /** Flottant dans [0, 1). */
  next(): number;
  /** Entier dans [min, max] inclus. */
  int(min: number, max: number): number;
  /** Entier non nul dans [-bound, bound]. */
  nonZeroInt(bound: number): number;
  /** Élément aléatoire d'un tableau non vide. */
  pick<T>(items: readonly T[]): T;
  bool(): boolean;
}

export function createRng(seed: string): Rng {
  const next = mulberry32(xmur3(seed)());
  const rng: Rng = {
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    nonZeroInt(bound) {
      const v = rng.int(1, bound);
      return next() < 0.5 ? -v : v;
    },
    pick(items) {
      if (items.length === 0) throw new Error("rng.pick: tableau vide");
      return items[Math.floor(next() * items.length)] as (typeof items)[number];
    },
    bool() {
      return next() < 0.5;
    },
  };
  return rng;
}

export function randomSeed(): string {
  return Math.random().toString(36).slice(2, 12);
}
