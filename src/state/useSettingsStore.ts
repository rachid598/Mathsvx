import { create } from "zustand";
import { loadSettings, saveSettings } from "@/core/store/profileRepo";
import {
  DEFAULT_ACCESSIBILITY_SETTINGS,
  type AccessibilitySettings,
} from "@/core/types/profile";

interface SettingsState {
  settings: AccessibilitySettings;
  hydrated: boolean;
  bootstrap: () => Promise<void>;
  update: (patch: Partial<AccessibilitySettings>) => Promise<void>;
}

/** Applique les réglages qui vivent au niveau document (police dyslexie,
 *  contraste) — hors du cycle de rendu React, comme un thème. */
function applyToDocument(settings: AccessibilitySettings): void {
  const root = document.documentElement;
  root.dataset.a11yFont = settings.dyslexicFont ? "dyslexic" : "default";
  root.dataset.a11yContrast = settings.highContrast ? "high" : "normal";
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_ACCESSIBILITY_SETTINGS,
  hydrated: false,

  bootstrap: async () => {
    const stored = await loadSettings();
    const settings = { ...DEFAULT_ACCESSIBILITY_SETTINGS, ...stored };
    applyToDocument(settings);
    set({ settings, hydrated: true });
  },

  update: async (patch) => {
    const settings = { ...get().settings, ...patch };
    applyToDocument(settings);
    set({ settings });
    await saveSettings(settings);
  },
}));
