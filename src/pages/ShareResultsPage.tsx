import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getAggregatedStats } from "@/core/store/eventLog";
import { encodeSnapshot } from "@/core/types/teacher";
import { useProfileStore } from "@/state/useProfileStore";

/**
 * « Montrer mes résultats » : l'élève affiche un QR contenant l'instantané
 * de ses stats (dérivées du log local), le professeur le scanne en mode
 * prof. Généré 100 % hors-ligne — c'est le canal de suivi officiel de
 * l'app, sans serveur ni donnée personnelle.
 */
export default function ShareResultsPage() {
  const profile = useProfileStore((s) => s.profile);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [totals, setTotals] = useState<{ attempts: number; success: number } | null>(null);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    void (async () => {
      const stats = await getAggregatedStats(profile.studentId, profile.classCode);
      const payload = encodeSnapshot(profile, stats);
      const url = await QRCode.toDataURL(payload, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 512,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      if (!cancelled) {
        setQrDataUrl(url);
        setTotals({ attempts: stats.totalAttempts, success: stats.totalSuccess });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  if (!profile) return null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-5">
      <Link
        to="/"
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="size-4" /> Accueil
      </Link>

      <header className="text-center">
        <h1 className="text-xl font-bold">Mes résultats</h1>
        <p className="mt-1 text-sm text-brand-400">
          {profile.classCode ? "Uniquement la classe " + profile.classCode : "Essais sans classe"}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Montre ce QR code à ton professeur pour qu'il le scanne.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-6">
          {qrDataUrl ? (
            // Fond blanc forcé : un QR sur fond sombre scanne mal.
            <img
              src={qrDataUrl}
              alt={`QR code des résultats de ${profile.pseudonym}`}
              className="w-full max-w-72 rounded-lg bg-white p-2"
            />
          ) : (
            <div className="aspect-square w-full max-w-72 animate-pulse rounded-lg bg-slate-800" />
          )}
          <div className="text-center">
            <p className="font-mono text-sm font-semibold text-brand-100">{profile.pseudonym}</p>
            {profile.classCode && (
              <p className="text-xs text-slate-500">Classe {profile.classCode}</p>
            )}
            {totals && (
              <p className="mt-1 text-xs text-slate-400">
                {totals.success} réussites sur {totals.attempts} questions
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-slate-500">
        Ce QR ne contient que ton pseudonyme, ta classe et tes scores — aucune
        donnée personnelle.
      </p>
    </main>
  );
}
