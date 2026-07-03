import { useState } from "react";
import { Dices, ShieldCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useProfileStore } from "@/state/useProfileStore";
import { SCHOOL_LEVELS, type SchoolLevel } from "@/core/types/profile";

/**
 * Premier lancement : création de l'identité 100% locale et anonyme.
 * Aucun champ nom/prénom/email n'existe — c'est structurel, pas une option.
 */
export function OnboardingScreen() {
  const draftPseudonym = useProfileStore((s) => s.draftPseudonym);
  const pendingClassCode = useProfileStore((s) => s.pendingClassCode);
  const rerollPseudonym = useProfileStore((s) => s.rerollPseudonym);
  const completeOnboarding = useProfileStore((s) => s.completeOnboarding);
  const [level, setLevel] = useState<SchoolLevel>("3e");
  const [submitting, setSubmitting] = useState(false);

  const start = async () => {
    setSubmitting(true);
    try {
      await completeOnboarding(level);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-5">
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          Maths<span className="text-brand-400">VX</span>
        </h1>
        <p className="text-sm text-slate-400">
          Entraîne-toi aux automatismes de maths, même sans connexion.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Ton pseudonyme</CardTitle>
          <CardDescription>
            Généré au hasard sur ton appareil. Ni nom, ni prénom, ni email —
            personne ne peut savoir qui tu es.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <p
              className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-3 text-center font-mono text-sm font-semibold text-brand-100"
              aria-live="polite"
            >
              {draftPseudonym}
            </p>
            <Button
              variant="outline"
              size="icon"
              onClick={rerollPseudonym}
              aria-label="Tirer un autre pseudonyme"
            >
              <Dices />
            </Button>
          </div>

          {pendingClassCode && (
            <p className="rounded-md bg-brand-500/10 px-3 py-2 text-center text-xs text-brand-100">
              Classe détectée : <span className="font-semibold">{pendingClassCode}</span>
            </p>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-300">Ton niveau</legend>
            <div className="grid grid-cols-4 gap-2">
              {SCHOOL_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  aria-pressed={level === lvl}
                  className={
                    level === lvl
                      ? "rounded-md bg-brand-600 py-2.5 text-sm font-semibold text-white"
                      : "rounded-md border border-slate-700 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                  }
                >
                  {lvl}
                </button>
              ))}
            </div>
          </fieldset>

          <Button
            size="lg"
            className="w-full"
            onClick={() => void start()}
            disabled={submitting}
          >
            C'est parti !
          </Button>
        </CardContent>
      </Card>

      <ul className="space-y-1.5 text-xs text-slate-500">
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0 text-success-400" />
          Aucune donnée personnelle collectée (conforme RGPD).
        </li>
        <li className="flex items-center gap-2">
          <WifiOff className="size-4 shrink-0 text-success-400" />
          Fonctionne à 100% en mode avion.
        </li>
      </ul>
    </main>
  );
}
