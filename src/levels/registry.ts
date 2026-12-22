import type { SchoolLevel } from "@/core/types/profile";

/**
 * Registre des niveaux — LA table du code-splitting.
 *
 * Chaque niveau est un module chargé par import() dynamique : Vite/Rollup
 * en fait un chunk séparé, et React.lazy (dans App.tsx) ne le télécharge
 * qu'à la première navigation vers ce niveau. Un élève de 6e ne télécharge
 * donc jamais le moteur d'automatismes de 3e. Une fois un chunk chargé, le
 * service worker l'a de toute façon précaché — le lazy-loading optimise le
 * PREMIER chargement (bundle initial ultra-léger), le précache garantit
 * l'offline ensuite.
 */
export interface LevelDefinition {
  id: SchoolLevel;
  label: string;
  path: string;
  description: string;
  available: boolean;
}

export const LEVELS: readonly LevelDefinition[] = [
  {
    id: "6e",
    label: "Sixième",
    path: "/6e",
    description: "Bientôt disponible",
    available: false,
  },
  {
    id: "5e",
    label: "Cinquième",
    path: "/5e",
    description: "Bientôt disponible",
    available: false,
  },
  {
    id: "4e",
    label: "Quatrième",
    path: "/4e",
    description: "Bientôt disponible",
    available: false,
  },
  {
    id: "3e",
    label: "Troisième",
    path: "/3e",
    description: "Automatismes, défi en 6 questions et épreuve blanche",
    available: true,
  },
];
