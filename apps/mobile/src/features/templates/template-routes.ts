import type { WorkoutTemplate } from "@mirra/contracts";
import { router, type Href } from "expo-router";
import { Alert } from "react-native";

import { MY_WORKOUTS } from "@/content/templates";
import { useWorkoutStore } from "@/features/workout/workout-store";

import { startCheck } from "./template-view";
import { useTemplatesStore } from "./templates-store";

/** My workouts routes live in the root stack (no dock). Other features link by these paths. */
export const TEMPLATE_ROUTES = {
  list: "/templates" as Href,
  create: "/templates/new" as Href,
  ask: "/templates/ask" as Href,
  /** Editor holding a Volt draft the store was primed with (`Edit first`). */
  draftEditor: { pathname: "/templates/new", params: { draft: "1" } } as Href,
  /** List with one workout's detail sheet open (Exercise tab rail). */
  detail: (id: string) => ({ pathname: "/templates", params: { open: id } }) as Href,
  edit: (id: string) => ({ pathname: "/templates/[id]", params: { id } }) as Href,
  pick: (swapKey?: string) => ({ pathname: "/templates/pick", params: swapKey ? { swap: swapKey } : {} }) as Href,
} as const;

/** Back, or the Exercise tab when the screen was opened cold (spec §8). */
export const leaveTemplates = (): void => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/exercise");
};

/** `New workout`: blocked with the limit line at the cap, no request sent. */
export const openNewWorkout = (): void => {
  if (useTemplatesStore.getState().blockedByCap()) return;
  router.push(TEMPLATE_ROUTES.create);
};

/**
 * Start a live workout from a workout the user made. An extra session: the week plan is not
 * touched. One live workout at a time; lifts that left the library are skipped.
 */
export const startTemplate = (t: WorkoutTemplate): boolean => {
  const check = startCheck(t, useWorkoutStore.getState());
  if (check.kind === "live") {
    Alert.alert(MY_WORKOUTS.liveOpen.title, undefined, [
      { text: MY_WORKOUTS.cancel, style: "cancel" },
      { text: MY_WORKOUTS.liveOpen.resume, onPress: () => router.push("/workout/live") },
    ]);
    return false;
  }
  if (check.kind === "empty") {
    useTemplatesStore.getState().setNotice(MY_WORKOUTS.nothingToStart);
    return false;
  }
  void useWorkoutStore.getState().start(check.workout);
  router.push("/workout/live");
  return true;
};

/** Delete with the confirm alert; the card leaves at once and comes back if the server refuses. */
export const confirmDelete = (id: string): void => {
  Alert.alert(MY_WORKOUTS.deleteAsk.title, MY_WORKOUTS.deleteAsk.body, [
    { text: MY_WORKOUTS.cancel, style: "cancel" },
    { text: MY_WORKOUTS.delete, style: "destructive", onPress: () => void useTemplatesStore.getState().remove(id) },
  ]);
};
