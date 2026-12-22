import { Link, Route, Routes } from "react-router-dom";
import { ArrowLeft, ChevronRight, GraduationCap, Target, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { AutomatismesModule } from "./automatismes/AutomatismesModule";
import { ChallengeModule } from "./automatismes/ChallengeModule";
import { ExamModule } from "./automatismes/ExamModule";
import { GENERATORS_3E } from "./automatismes/engine/registry";

/**
 * Module de niveau 3e — chunk chargé dynamiquement (React.lazy dans
 * App.tsx). Tout le moteur d'automatismes vit dans ce chunk : un élève
 * d'un autre niveau ne le télécharge jamais.
 */
export default function LevelTroisieme() {
  return (
    <Routes>
      <Route index element={<TroisiemeHome />} />
      <Route path="automatismes" element={<AutomatismesModule />} />
      <Route path="defi" element={<ChallengeModule />} />
      <Route path="epreuve" element={<ExamModule />} />
    </Routes>
  );
}

function TroisiemeHome() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-5">
      <Link
        to="/"
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="size-4" /> Accueil
      </Link>

      <header>
        <h1 className="text-2xl font-bold tracking-tight">Troisième</h1>
        <p className="mt-1 text-sm text-slate-400">
          Prépare l'épreuve du Brevet — session 2026.
        </p>
      </header>

      <Link to="automatismes" className="group">
        <Card className="transition-colors group-hover:border-brand-500/60">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-md bg-brand-500/15 p-2.5">
              <Zap className="size-6 text-brand-400" />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold">Entraînement libre</h2>
              <p className="text-xs text-slate-400">
                10 questions, correction immédiate
              </p>
            </div>
            <ChevronRight className="size-5 text-brand-400" />
          </CardContent>
        </Card>
      </Link>

      <Link to="defi" className="group">
        <Card className="border-brand-500/40 bg-brand-500/10 transition-colors group-hover:border-brand-400">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-md bg-brand-500/15 p-2.5">
              <Target className="size-6 text-brand-400" />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold">Mon défi en 6 questions</h2>
              <p className="mt-1 text-xs text-slate-300">
                Reprends tes erreurs, essaie deux variantes et explore deux thèmes peu travaillés.
              </p>
            </div>
            <ChevronRight className="size-5 text-brand-400" />
          </CardContent>
        </Card>
      </Link>

      <Link to="epreuve" className="group">
        <Card className="transition-colors group-hover:border-brand-500/60">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="rounded-md bg-success-500/15 p-2.5">
              <GraduationCap className="size-6 text-success-400" />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold">Épreuve blanche</h2>
              <p className="text-xs text-slate-400">
                Format Brevet : 9 questions • 20 min • notée sur 6
              </p>
            </div>
            <ChevronRight className="size-5 text-success-400" />
          </CardContent>
        </Card>
      </Link>

      <section className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Au programme
        </p>
        <ul className="space-y-1 text-sm text-slate-400">
          {GENERATORS_3E.map((g) => (
            <li key={g.exoId} className="flex items-center gap-2">
              <span className="size-1 rounded-full bg-brand-500" />
              {g.title}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
