import { router, type Href } from "expo-router";

import type { EntryId } from "@/content/guide";
import { openAskVolt } from "@/features/coach/open-ask-volt";
import { openRebuild } from "@/features/coach/open-rebuild";

/** `Meal plan` lands on Fuel scrolled to today's meals (FuelScreen reads `section`). */
export const MEAL_PLAN_HREF = { pathname: "/(tabs)/fuel", params: { section: "plan" } } as const;

/**
 * AMI-237 owns `/templates`. This ticket links to it by path only; until that route exists
 * the link lands on `app/+not-found.tsx` (a plain "Coming soon" screen), never a crash.
 */
export const MY_WORKOUTS_HREF = "/templates" as Href;
/** Chat chip `Make a workout` (AMI-237's Ask Volt builder). Same rule: path only. */
export const MY_WORKOUTS_ASK_HREF = "/templates/ask" as Href;

/**
 * The one way into each of the four jobs (spec r6-discoverability §1), shared by Today's
 * Volt bar and tiles, the guide sheet and the guide screen. AI entries check Pro on the
 * client first, so a free account gets the Pro sheet and no request is sent.
 */
export const openEntry = (id: EntryId): void => {
  if (id === "askVolt") return openAskVolt();
  if (id === "rebuild") return openRebuild("/(tabs)/rebuild");
  if (id === "mealPlan") return router.push(MEAL_PLAN_HREF);
  router.push(MY_WORKOUTS_HREF);
};
