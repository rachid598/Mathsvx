import { getDb } from "@/core/store/db";
import type { AccessibilitySettings, AnonymousProfile } from "@/core/types/profile";

const PROFILE_KEY = "current";
const SETTINGS_KEY = "current";

export async function loadProfile(): Promise<AnonymousProfile | null> {
  const db = await getDb();
  return (await db.get("profile", PROFILE_KEY)) ?? null;
}

export async function saveProfile(profile: AnonymousProfile): Promise<void> {
  const db = await getDb();
  await db.put("profile", profile, PROFILE_KEY);
}

export async function loadSettings(): Promise<AccessibilitySettings | null> {
  const db = await getDb();
  return (await db.get("settings", SETTINGS_KEY)) ?? null;
}

export async function saveSettings(settings: AccessibilitySettings): Promise<void> {
  const db = await getDb();
  await db.put("settings", settings, SETTINGS_KEY);
}
