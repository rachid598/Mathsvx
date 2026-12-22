import { Link } from "react-router-dom";
import { ChevronRight, QrCode, Settings2 } from "lucide-react";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { InstallPrompt } from "@/components/InstallPrompt";
import { LEVELS } from "@/levels/registry";
import { useProfileStore } from "@/state/useProfileStore";
import { useSettingsStore } from "@/state/useSettingsStore";

export function HomePage() {
  const profile = useProfileStore((s) => s.profile);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (!profile) return null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-5">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Maths<span className="text-brand-400">VX</span>
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">{profile.pseudonym}</p>
          {profile.classCode && (
            <p className="mt-0.5 text-xs text-slate-500">Classe {profile.classCode}</p>
          )}
        </div>
        <button
          onClick={() => setSettingsOpen((o) => !o)}
          aria-label="Réglages d'accessibilité"
          aria-expanded={settingsOpen}
          className="rounded-md p-2 text-slate-400 hover:bg-slate-800"
        >
          <Settings2 className="size-5" />
        </button>
      </header>

      {settingsOpen && <AccessibilityPanel />}

      <InstallPrompt />

      <section aria-label="Niveaux" className="flex flex-col gap-3">
        {LEVELS.map((level) =>
          level.available ? (
            <Link key={level.id} to={level.path} className="group">
              <Card className="transition-colors group-hover:border-brand-500/60">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <h2 className="font-semibold">{level.label}</h2>
                    <p className="text-xs text-slate-400">{level.description}</p>
                  </div>
                  <ChevronRight className="size-5 text-brand-400" />
                </CardContent>
              </Card>
            </Link>
          ) : (
            <Card key={level.id} className="opacity-45">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <h2 className="font-semibold">{level.label}</h2>
                  <p className="text-xs text-slate-500">{level.description}</p>
                </div>
              </CardContent>
            </Card>
          ),
        )}
      </section>

      <Link to="/partage" className="group">
        <Card className="transition-colors group-hover:border-brand-500/60">
          <CardContent className="flex items-center gap-4 p-4">
            <QrCode className="size-5 text-brand-400" />
            <div className="flex-1">
              <h2 className="text-sm font-semibold">Montrer mes résultats</h2>
              <p className="text-xs text-slate-400">
                QR code à faire scanner par ton professeur
              </p>
            </div>
            <ChevronRight className="size-5 text-brand-400" />
          </CardContent>
        </Card>
      </Link>

      <footer className="mt-auto pt-4 text-center">
        <Link to="/prof" className="text-sm text-slate-400 hover:text-slate-200">
          Mode professeur
        </Link>
        <p className="mt-2 text-xs text-slate-400">MathsVX · v0.2.0</p>
      </footer>
    </main>
  );
}

function AccessibilityPanel() {
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>
            Police adaptée dyslexie
            <span className="block text-xs text-slate-500">
              Lettres plus espacées, plus faciles à distinguer
            </span>
          </span>
          <Switch
            checked={settings.dyslexicFont}
            onCheckedChange={(v) => void update({ dyslexicFont: v })}
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>
            Lecture audio des énoncés
            <span className="block text-xs text-slate-500">
              Bouton 🔊 sur chaque question (voix du téléphone)
            </span>
          </span>
          <Switch
            checked={settings.speechSynthesisEnabled}
            onCheckedChange={(v) => void update({ speechSynthesisEnabled: v })}
          />
        </label>
      </CardContent>
    </Card>
  );
}
