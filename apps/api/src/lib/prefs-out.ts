import {
  TrainingLocationSchema,
  toTrainerPersonaId,
  type OnboardingPreferences,
} from "@mirra/contracts";

import type { preferences } from "../db/schema";
import { parseJson } from "./json";
import { v2Out } from "./onboarding-v2";

type PrefsRow = typeof preferences.$inferSelect;

const toTrainingLocation = (
  value: string | null | undefined,
): OnboardingPreferences["trainingLocation"] => {
  const parsed = TrainingLocationSchema.safeParse(value ?? "gym");
  return parsed.success ? parsed.data : "gym";
};

/** DB preferences row → API shape (shared by GET /v1/me and PATCH /v1/me/preferences). */
export const toPreferencesOut = (prefs: PrefsRow): OnboardingPreferences => ({
  primaryGoal: prefs.primaryGoal as OnboardingPreferences["primaryGoal"],
  experience: prefs.experience as OnboardingPreferences["experience"],
  equipment: parseJson<string[]>(prefs.equipmentJson, []),
  trainDays: parseJson<number[]>(prefs.trainDaysJson, []),
  sessionMinutes: prefs.sessionMinutes as OnboardingPreferences["sessionMinutes"],
  dietTags: parseJson<string[]>(prefs.dietTagsJson, []),
  foodsAvoid: prefs.foodsAvoid,
  cuisineStyles: parseJson<OnboardingPreferences["cuisineStyles"]>(prefs.cuisineJson, []),
  units: prefs.units as OnboardingPreferences["units"],
  trainerPersona: toTrainerPersonaId(prefs.trainerPersona),
  physiqueTarget: (prefs.physiqueTarget as OnboardingPreferences["physiqueTarget"]) ?? null,
  lifestyleNotes: prefs.lifestyleNotes ?? null,
  trainingLocation: toTrainingLocation(prefs.trainingLocation),
  mealsPerDay: prefs.mealsPerDay ?? null,
  ...v2Out(prefs),
});
