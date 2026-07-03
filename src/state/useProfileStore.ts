import { create } from "zustand";
import { uuid } from "@/lib/uuid";
import { generatePseudonym } from "@/core/onboarding/pseudonym";
import { consumeDeepLink } from "@/core/onboarding/deepLink";
import { loadProfile, saveProfile } from "@/core/store/profileRepo";
import { requestPersistentStorage } from "@/core/store/db";
import type { AnonymousProfile, SchoolLevel } from "@/core/types/profile";

interface ProfileState {
  /** null tant que l'hydratation IndexedDB n'est pas terminée. */
  hydrated: boolean;
  profile: AnonymousProfile | null;
  /** Pseudo proposé pendant l'onboarding (re-tirable avant validation). */
  draftPseudonym: string;
  /** Code classe intercepté par deep link, en attente de validation. */
  pendingClassCode: string | null;
  /** true juste après un scan de QR code classe → pousse l'écran A2HS. */
  suggestInstall: boolean;

  bootstrap: () => Promise<void>;
  rerollPseudonym: () => void;
  completeOnboarding: (level: SchoolLevel) => Promise<void>;
  setClassCode: (code: string | null) => Promise<void>;
  dismissInstallSuggestion: () => void;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  hydrated: false,
  profile: null,
  draftPseudonym: generatePseudonym(),
  pendingClassCode: null,
  suggestInstall: false,

  bootstrap: async () => {
    // Intercepte ?classe=... AVANT tout rendu de route : le paramètre est
    // consommé et retiré de l'URL une seule fois par chargement.
    const { classCode, cameFromClassLink } = consumeDeepLink();
    const stored = await loadProfile();

    if (stored) {
      // Profil existant : un nouveau QR code met simplement à jour la classe
      // (changement d'année scolaire, élève qui change de groupe).
      const profile =
        classCode && classCode !== stored.classCode
          ? { ...stored, classCode }
          : stored;
      if (profile !== stored) await saveProfile(profile);
      set({
        hydrated: true,
        profile,
        suggestInstall: cameFromClassLink && !isStandalone(),
      });
      return;
    }

    set({
      hydrated: true,
      pendingClassCode: classCode,
      suggestInstall: cameFromClassLink && !isStandalone(),
    });
  },

  rerollPseudonym: () => set({ draftPseudonym: generatePseudonym() }),

  completeOnboarding: async (level) => {
    const { draftPseudonym, pendingClassCode } = get();
    const profile: AnonymousProfile = {
      studentId: uuid(),
      pseudonym: draftPseudonym,
      classCode: pendingClassCode,
      level,
      createdAt: new Date().toISOString(),
    };
    await saveProfile(profile);
    // Signal d'engagement utilisateur fraîchement acquis : c'est LE bon
    // moment pour demander la persistance du stockage (anti-éviction iOS).
    await requestPersistentStorage();
    set({ profile, pendingClassCode: null });
  },

  setClassCode: async (code) => {
    const { profile } = get();
    if (!profile) {
      set({ pendingClassCode: code });
      return;
    }
    const updated = { ...profile, classCode: code };
    await saveProfile(updated);
    set({ profile: updated });
  },

  dismissInstallSuggestion: () => set({ suggestInstall: false }),
}));

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // Safari iOS expose un non-standard navigator.standalone.
    ("standalone" in navigator && (navigator as { standalone?: boolean }).standalone === true)
  );
}
