import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useProfileStore } from "@/state/useProfileStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { OnboardingScreen } from "@/pages/OnboardingScreen";
import { HomePage } from "@/pages/HomePage";
import { UpdateToast } from "@/components/UpdateToast";

/*
 * Code-splitting par niveau : chaque import() ci-dessous devient un chunk
 * Rollup indépendant, téléchargé uniquement à la première visite du niveau.
 * Le bundle initial ne contient que l'app shell + l'onboarding + l'accueil.
 */
const LevelTroisieme = lazy(() => import("@/levels/troisieme"));
const LevelQuatrieme = lazy(() => import("@/levels/quatrieme"));
const LevelCinquieme = lazy(() => import("@/levels/cinquieme"));
const LevelSixieme = lazy(() => import("@/levels/sixieme"));
// Chunks séparés aussi pour le partage (lib QR) et le mode prof (caméra,
// jsQR) : un élève qui s'entraîne ne télécharge ni l'un ni l'autre.
const ShareResultsPage = lazy(() => import("@/pages/ShareResultsPage"));
const TeacherModule = lazy(() => import("@/features/teacher"));

function SplashFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div
        className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-brand-500"
        role="status"
        aria-label="Chargement"
      />
    </div>
  );
}

export default function App() {
  const [blocked, setBlocked] = useState(false);
  const profileHydrated = useProfileStore((s) => s.hydrated);
  const profile = useProfileStore((s) => s.profile);
  const bootstrapProfile = useProfileStore((s) => s.bootstrap);
  const bootstrapSettings = useSettingsStore((s) => s.bootstrap);

  useEffect(() => {
    const onBlocked = () => setBlocked(true);
    window.addEventListener("mathsvx:blocked", onBlocked);
    void bootstrapProfile();
    void bootstrapSettings();
    return () => window.removeEventListener("mathsvx:blocked", onBlocked);
  }, [bootstrapProfile, bootstrapSettings]);

  if (blocked && !profileHydrated) {
    return <p role="status" className="mx-auto max-w-md p-6">
      Ferme les autres onglets MathsVX pour terminer la mise à jour de ta sauvegarde.
    </p>;
  }
  if (!profileHydrated) return <SplashFallback />;

  // Premier lancement : génération locale de l'identité anonyme avant tout.
  if (!profile) return <OnboardingScreen />;

  return (
    <>
      <Suspense fallback={<SplashFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/3e/*" element={<LevelTroisieme />} />
          <Route path="/4e/*" element={<LevelQuatrieme />} />
          <Route path="/5e/*" element={<LevelCinquieme />} />
          <Route path="/6e/*" element={<LevelSixieme />} />
          <Route path="/partage" element={<ShareResultsPage />} />
          <Route path="/prof/*" element={<TeacherModule />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <UpdateToast />
    </>
  );
}
