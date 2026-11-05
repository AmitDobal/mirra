import {
  s06Target,
  s11GeneratingWeek,
  s12WeekReveal,
  s13Paywall,
} from "../../../assets/stitch";

import { cardGender, imageryModeForSex, type ImageryMode } from "./flow/variants";
import { useOnboardingStore } from "./store";
import type { SexId } from "./types";

/** Resolved asset gender for people imagery after body-stats. */
export type ImageryGender = "female" | "male";

/**
 * Single-hero asset gender: `female` → female, otherwise male. Under `mixed` mode
 * (prefer_not / unset, AMI-186) screens should show the abstract motion poster instead
 * (`heroFallback: true`); the male asset stays as the interim value.
 */
export const imageryGenderForSex = (sex: SexId | null): ImageryGender =>
  sex === "female" ? "female" : "male";

export type OnboardingImagery = {
  gender: ImageryGender;
  /** `female | male | mixed` from `flow/variants.ts`. */
  mode: ImageryMode;
  /** True when single-hero slots (S06, S13 coach) should use the motion poster (AMI-189/190). */
  heroFallback: boolean;
  targetAthlete: number;
  generating: {
    athleteSquatBw: number;
    sprinterKneelingBw: number;
    athleteBarbellBw: number;
  };
  weekRevealWorkouts: readonly [number, number, number];
  paywallCoach: number;
};

/** Pick gendered Stitch people assets for post-sex onboarding screens. */
export const getOnboardingImagery = (
  sex: SexId | null,
): OnboardingImagery => {
  const gender = imageryGenderForSex(sex);
  const mode = imageryModeForSex(sex);
  // Card rows: mixed mode alternates F / M / F by index.
  const s11 = (i: number) => s11GeneratingWeek[cardGender(mode, i)];
  const s12 = (i: number) => s12WeekReveal[cardGender(mode, i)];
  return {
    gender,
    mode,
    heroFallback: mode === "mixed",
    targetAthlete: s06Target[gender].athleteTyingShoes,
    generating: {
      athleteSquatBw: s11(0).athleteSquatBw,
      sprinterKneelingBw: s11(1).sprinterKneelingBw,
      athleteBarbellBw: s11(2).athleteBarbellBw,
    },
    weekRevealWorkouts: [
      s12(0).dumbbellOverheadPress,
      s12(1).barbellBentOverRow,
      s12(2).barbellBackSquat,
    ],
    paywallCoach: s13Paywall[gender].coachCutout,
  };
};

/** Store-derived imagery for onboarding screens that show people. */
export const useOnboardingImagery = (): OnboardingImagery => {
  const sex = useOnboardingStore((s) => s.sex);
  return getOnboardingImagery(sex);
};
