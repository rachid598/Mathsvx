import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUpdateStore } from "@/state/useUpdateStore";

/**
 * Bannière discrète « nouvelle version disponible ». L'activation reste à
 * l'initiative de l'utilisateur — jamais de rechargement surprise pendant
 * une session d'exercices.
 */
export function UpdateToast() {
  const waitingWorker = useUpdateStore((s) => s.waitingWorker);
  const applyUpdate = useUpdateStore((s) => s.applyUpdate);

  if (!waitingWorker) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-md items-center justify-between gap-3 border-t border-brand-500/40 bg-slate-900/95 p-3 backdrop-blur-sm"
    >
      <p className="text-sm text-slate-200">Nouvelle version disponible.</p>
      <Button size="sm" onClick={applyUpdate}>
        <RefreshCw /> Mettre à jour
      </Button>
    </div>
  );
}
