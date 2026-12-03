import { useEffect, useState } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";

import { SCAN } from "@/content/meal-snap";
import { grid, radii, tone } from "@/theme/r5";
import { ProgressFill, Screen, ScreenHeader, Txt, Volt, poseForEvent } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

import { SCAN_STEP_MS, scanStepAt } from "./result-model";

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

/**
 * Meal scan (spec r5-revamp §7.3): the user's photo in a plain dark frame, Volt thinking
 * under it, one status line that rolls as the steps pass, and a bar. No scan line, no scrim,
 * no text on the photo. Described meals have no photo: Volt is the subject.
 */
export const AnalyzingView = ({ photoUri, onCancel }: Props) => {
  const { height } = useWindowDimensions();
  const step = useScanStep();
  const status = SCAN.statuses[step]!;
  const roll = useDigitRoll(status);
  const small = height < 700;

  return (
    <Screen scroll={false} header={<ScreenHeader variant="modal" onBack={onCancel} backLabel={SCAN.cancel} />}>
      <View style={styles.body}>
        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            accessibilityLabel="Your meal photo"
            style={[styles.photo, small ? styles.photoSmall : null]}
          />
        ) : null}
        <Volt pose={poseForEvent("ai-working")} size={photoUri ? (small ? 96 : 120) : 160} />
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={status}
          accessibilityLiveRegion="polite"
          style={styles.status}
        >
          <Animated.View style={roll}>
            <Txt role="heading" center numberOfLines={1} fit>
              {status}
            </Txt>
          </Animated.View>
          <ProgressFill value={step + 1} target={SCAN.statuses.length} />
        </View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x6 },
  photo: { width: "100%", height: 240, borderRadius: radii.thumb, backgroundColor: tone.card },
  photoSmall: { height: 160 },
  status: { alignSelf: "stretch", gap: grid.x3, paddingHorizontal: grid.x8 },
});
