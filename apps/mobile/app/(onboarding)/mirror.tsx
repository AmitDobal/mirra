import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { onboardingCopy } from "@/content/onboarding";
import { planCopy } from "@/content/onboarding-v3";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { MirrorCard } from "@/features/onboarding/v3/plan/MirrorCard";
import { useMirrorCapture } from "@/features/onboarding/v3/plan/use-mirror-capture";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";
import { grid } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";

/**
 * Optional starting photo (adults only). Camera / library capture and the R2 upload are
 * unchanged (`useMirrorCapture`). Volt cheers on capture; a failed upload says what happened
 * and what to do above the card (fades in, 160 ms).
 */
const MirrorScreen = () => {
  const c = onboardingCopy.mirror;
  const v3 = planCopy.mirror;
  const flow = useFlowStep("mirror");
  const reduced = useReducedMotion();
  const react = useQuizVolt();
  const m = useMirrorCapture({ onDone: () => flow.next(), onCaptured: () => react("cheer") });

  const primaryLabel = m.uploading ? c.uploading : m.uploadFailed ? c.retryUpload : m.mirrorUri ? c.continue : v3.buttons[0];
  const secondary = m.uploadFailed
    ? { label: c.continueAnyway, onPress: m.continueAnyway }
    : m.mirrorUri
      ? { label: c.retake, onPress: m.capture }
      : { label: v3.buttons[1], onPress: m.skip };

  return (
    <QuizScreen
      bubble={v3.bubble}
      cta={{ label: primaryLabel, disabled: m.locked, onPress: m.primary }}
      secondary={{ ...secondary, disabled: m.locked }}
    >
      {m.uploadFailed ? (
        <Animated.View
          accessibilityRole="alert"
          entering={reduced ? undefined : FadeIn.duration(DUR.quick)}
          style={styles.alert}
        >
          <Txt role="subhead" ink="danger">
            {c.uploadFailedTitle}
          </Txt>
          <Txt role="bodySm" ink="muted">
            {c.uploadFailedBody}
          </Txt>
        </Animated.View>
      ) : null}
      <View style={styles.card}>
        <MirrorCard uri={m.mirrorUri} privateLabel={v3.helpers[0]} disabled={m.locked} onPress={m.capture} />
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  alert: { gap: grid.x1, marginBottom: grid.x4 },
  card: { flex: 1 },
});

export default MirrorScreen;
