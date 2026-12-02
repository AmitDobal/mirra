import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme/tokens";
import { Button } from "@/ui";

import { OnboardingShell } from "../components/OnboardingShell";
import { QuizBubble } from "./QuizBubble";
import { VoltSlot } from "./VoltSlot";

export type QuizAction = {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};

type Props = {
  /** Volt's question (from `content/onboarding-v3`). */
  readonly bubble: string;
  readonly info?: string;
  readonly children?: ReactNode;
  /** Sticky CTA: only multi-pick / numeric steps (or auto steps with a screen reader on). */
  readonly cta?: QuizAction;
  /** Ghost link under the CTA (Skip / Not sure / Nothing). */
  readonly secondary?: QuizAction;
  readonly scroll?: boolean;
};

/**
 * v3 quiz shell (arch §4.3, Stitch s03c): Volt spot top-left (48 pt slot; `VoltHost` draws
 * over it later) + bubble as the first a11y header, answer area 24 pt below, optional sticky
 * footer. The layout's `FlowHeader` floats above, so the shell starts under it.
 */
export const QuizScreen = ({ bubble, info, children, cta, secondary, scroll = true }: Props) => {
  const footer =
    cta || secondary ? (
      <>
        {cta ? <Button label={cta.label} disabled={cta.disabled} onPress={cta.onPress} /> : null}
        {secondary ? (
          <Button label={secondary.label} variant="ghost" disabled={secondary.disabled} onPress={secondary.onPress} />
        ) : null}
      </>
    ) : undefined;
  return (
    <OnboardingShell topInset={false} scroll={scroll} footer={footer}>
      <View style={styles.voltRow}>
        <VoltSlot />
        <QuizBubble text={bubble} info={info} />
      </View>
      <View style={styles.answers}>{children}</View>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  voltRow: { flexDirection: "row", alignItems: "flex-start" },
  answers: { marginTop: space.lg + 4, flexGrow: 1 },
});
