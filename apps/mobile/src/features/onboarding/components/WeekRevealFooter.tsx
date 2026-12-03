import { router } from "expo-router";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { Button } from "@/ui/kit";

import { AFTER_WEEK_REVEAL } from "../funnel-steps";

const [LOOKS_GOOD, EDIT] = brandCopy.weekReveal.buttons;

/** Week reveal footer: `Looks good` → timeline; `Edit answers` (ghost) → quiz start. */
export const WeekRevealFooter = () => (
  <>
    <Button label={LOOKS_GOOD} onPress={() => router.push(AFTER_WEEK_REVEAL)} />
    <Button label={EDIT} variant="ghost" size="md" onPress={() => router.replace("/(onboarding)/goal")} />
  </>
);
