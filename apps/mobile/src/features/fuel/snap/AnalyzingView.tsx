import { X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SCAN } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { StepPips } from "@/ui/visual/StepPips";

import { MEAL_PHOTO } from "../parts/meal-photo";
import { PhotoScrim } from "./PhotoScrim";
import { SCAN_STEP_MS, scanStepAt } from "./result-model";
import { ScanReticle } from "./ScanReticle";

/** Walks the 4 statuses once, then holds on `Adding up…` until the API answers. */
const useScanStep = (): number => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const next = scanStepAt(Date.now() - start);
      setStep(next);
      if (next >= SCAN.statuses.length - 1) clearInterval(id);
    }, SCAN_STEP_MS / 2);
    return () => clearInterval(id);
  }, []);
  return step;
};

type Props = {
  readonly photoUri: string | null;
  readonly onCancel: () => void;
};

/** s52 analyzing: full-bleed photo, brackets + one scan line, one 2-word status chip, 4 pips. */
export const AnalyzingView = ({ photoUri, onCancel }: Props) => {
  const insets = useSafeAreaInsets();
  const step = useScanStep();
  const status = SCAN.statuses[step]!;

  return (
    <View style={styles.root}>
      <Image
        source={photoUri ? { uri: photoUri } : MEAL_PHOTO}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      <PhotoScrim variant="scan" />

      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={SCAN.cancel}
          onPress={onCancel}
          hitSlop={8}
          style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}
        >
          <X size={18} strokeWidth={2.2} color={color.onSurface} />
        </Pressable>
      </View>

      <View pointerEvents="none" style={styles.center}>
        <ScanReticle />
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={status}
          accessibilityLiveRegion="polite"
          style={sx(
            "flex-row items-center gap-space-sm rounded-full border border-surface-container-high bg-surface-container-low/90 px-4 py-2",
          )}
        >
          <View style={sx("h-2 w-2 rounded-full bg-primary-fixed")} />
          <Text style={sx("font-label-md text-label-md text-on-surface")}>{status}</Text>
        </View>
        <View style={styles.pips}>
          <StepPips total={SCAN.statuses.length} done={step + 1} size={6} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  top: { paddingHorizontal: 20 },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  pips: { marginTop: 12 },
});
