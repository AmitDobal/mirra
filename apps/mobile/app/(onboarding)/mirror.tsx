import { StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { MirrorCard } from "@/features/onboarding/v3/plan/MirrorCard";
import { useMirrorCapture } from "@/features/onboarding/v3/plan/use-mirror-capture";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";
import { color, font, radius, space, type } from "@/theme/tokens";

/**
 * S10c — Optional mirror selfie (adults only). Camera / library capture and the R2 upload
 * are unchanged (`useMirrorCapture`); copy is cut to Volt's question. Volt cheers on capture.
 */
const MirrorScreen = () => {
  const c = onboardingCopy.mirror;
  const v3 = planCopy.mirror;
  const flow = useFlowStep("mirror");
  const hasPhoto = useOnboardingStore((s) => s.mirrorUri !== null);
  const react = useQuizVolt({ answered: hasPhoto });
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
        <View accessibilityRole="alert" style={styles.alert}>
          <Text style={styles.alertTitle}>{c.uploadFailedTitle}</Text>
          <Text style={styles.alertBody}>{c.uploadFailedBody}</Text>
        </View>
      ) : null}
      <MirrorCard uri={m.mirrorUri} privateLabel={v3.helpers[0]} disabled={m.locked} onPress={m.capture} />
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  alert: {
    marginBottom: space.md,
    padding: space.md,
    borderRadius: radius.DEFAULT,
    borderWidth: 1,
    borderColor: color.error,
    backgroundColor: color.surfaceContainerLow,
  },
  alertTitle: { fontFamily: font.labelBold, fontSize: type.labelLg.size, color: color.error },
  alertBody: {
    marginTop: space.xs,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
});

export default MirrorScreen;
