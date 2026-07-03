import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

/** Écran provisoire des niveaux pas encore ouverts (6e, 5e, 4e). Chaque
 *  niveau reste un chunk séparé : quand son contenu arrivera, il ne
 *  grossira jamais le bundle initial ni les chunks des autres niveaux. */
export function PlaceholderLevel({ label }: { label: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-5">
      <Link to="/" className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200">
        <ArrowLeft className="size-4" /> Accueil
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <h1 className="text-2xl font-bold">{label}</h1>
        <p className="text-sm text-slate-400">
          Ce niveau arrive bientôt. En attendant, le niveau 3e est ouvert !
        </p>
      </div>
    </main>
  );
}
