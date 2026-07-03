import { useEffect, useState } from "react";
import { Share, PlusSquare, X, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useProfileStore } from "@/state/useProfileStore";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Capturé au niveau module : Chrome/Edge émettent `beforeinstallprompt`
 * très tôt, souvent avant le montage de React. On le retient pour pouvoir
 * déclencher l'installation au moment où NOUS le décidons (juste après le
 * scan du QR code classe).
 */
let deferredInstallEvent: BeforeInstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallEvent = e as BeforeInstallPromptEvent;
  });
}

function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * Bannière "Ajouter à l'écran d'accueil", poussée automatiquement après un
 * deep link ?classe=... (voir useProfileStore.suggestInstall). Une PWA
 * installée = précache complet + navigator.storage.persist() plus fiable
 * + plein écran : c'est le mode nominal en classe.
 */
export function InstallPrompt() {
  const suggestInstall = useProfileStore((s) => s.suggestInstall);
  const dismiss = useProfileStore((s) => s.dismissInstallSuggestion);
  const [installable, setInstallable] = useState(deferredInstallEvent !== null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      deferredInstallEvent = e as BeforeInstallPromptEvent;
      setInstallable(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!suggestInstall) return null;

  const triggerInstall = async () => {
    if (!deferredInstallEvent) return;
    await deferredInstallEvent.prompt();
    const { outcome } = await deferredInstallEvent.userChoice;
    if (outcome === "accepted") dismiss();
    deferredInstallEvent = null;
    setInstallable(false);
  };

  return (
    <Card className="border-brand-500/40 bg-brand-500/10">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium">
            Ajoute MathsVX à ton écran d'accueil pour t'entraîner même sans
            connexion.
          </p>
          <button
            onClick={dismiss}
            aria-label="Fermer"
            className="rounded p-1 text-slate-400 hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        {installable ? (
          <Button onClick={() => void triggerInstall()} size="sm" className="self-start">
            <Download /> Installer l'application
          </Button>
        ) : isIOS() ? (
          <p className="flex flex-wrap items-center gap-1 text-xs text-slate-300">
            Touche <Share className="inline size-4 text-brand-400" aria-label="Partager" />
            puis
            <PlusSquare className="inline size-4 text-brand-400" aria-label="Ajouter" />
            <span className="font-medium">« Sur l'écran d'accueil »</span>.
          </p>
        ) : (
          <p className="text-xs text-slate-300">
            Dans le menu du navigateur, choisis « Ajouter à l'écran d'accueil ».
          </p>
        )}
      </CardContent>
    </Card>
  );
}
