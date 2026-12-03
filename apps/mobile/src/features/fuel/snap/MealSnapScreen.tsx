import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import { useFuelStore } from "../fuel-store";
import { promptRebalanceIfOffPlan } from "../rebalance-prompt";
import { AnalyzingView } from "./AnalyzingView";
import { DescribeView } from "./DescribeView";
import { FailView } from "./FailView";
import { ResultView } from "./ResultView";
import { useMealSnap, type SnapMode } from "./use-meal-snap";

const toMode = (raw: string | string[] | undefined): SnapMode => {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === "gallery" || v === "describe" ? v : "camera";
};

/**
 * Meal snap: pick → analysing → editable result → save (local write first, then sync).
 * Each phase is its own `Screen`, so header, body and sticky action never share pixels.
 * The AI estimate starts only from the user's pick or `Analyze` tap (see `use-meal-snap`).
 */
export const MealSnapScreen = () => {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const handleExit = useCallback(() => router.back(), []);
  const snap = useMealSnap(toMode(mode), handleExit);
  const target = useFuelStore((s) => s.target);

  const handleSave = async () => {
    const kcal = await snap.save();
    if (kcal === null) return;
    // Land on Fuel (not the Log meal screen we may have come from).
    router.replace("/(tabs)/fuel");
    void promptRebalanceIfOffPlan(kcal);
  };
  const handleManual = () => router.replace("/(tabs)/log-meal");

  const { phase } = snap;
  if (phase.name === "describe") {
    return <DescribeView initial={snap.description} onSubmit={snap.describe} onClose={snap.cancel} />;
  }
  if (phase.name === "failed") {
    return (
      <FailView
        failure={phase.failure}
        onRetry={snap.retry}
        onDescribe={snap.retakeAsDescribe}
        onManual={handleManual}
        onClose={snap.cancel}
      />
    );
  }
  if (phase.name === "result" && snap.draft) {
    return (
      <ResultView
        draft={snap.draft}
        onDraft={snap.setDraft}
        photoUri={snap.photo?.uri ?? null}
        targetKcal={target}
        saving={snap.saving}
        saveError={snap.saveError}
        onSave={() => void handleSave()}
        onClose={snap.cancel}
        onRetake={snap.retake}
        onRefine={snap.refine}
      />
    );
  }
  return <AnalyzingView photoUri={snap.photo?.uri ?? null} onCancel={snap.cancel} />;
};
