import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { color, space } from "@/theme/tokens";
import { KEYBOARD_BEHAVIOR } from "@/ui/keyboard";

import { QUIZ_CONTENT_GAP, QUIZ_HEADER_BODY } from "../quiz-v2-model";

type OnboardingShellProps = {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  /**
   * `false` on quiz steps: the layout's floating `FlowHeader` covers the top, so content
   * starts 24 pt below its progress track (Stitch S03b/S05).
   */
  topInset?: boolean;
};

/** Safe-area shell (quiz steps pass `topInset={false}` under the layout FlowHeader) with optional sticky footer for quiz CTAs (footer rides above the keyboard). */
export const OnboardingShell = ({
  header,
  footer,
  children,
  scroll = true,
  topInset = true,
}: OnboardingShellProps) => {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={styles.root}>
      <View
        style={[
          styles.root,
          {
            paddingTop: topInset ? insets.top + space.sm : insets.top + QUIZ_HEADER_BODY + QUIZ_CONTENT_GAP,
            paddingBottom: insets.bottom + space.md,
          },
        ]}
      >
        {header ? <View style={styles.pad}>{header}</View> : null}
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.pad]}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.background,
  },
  flex: {
    flex: 1,
  },
  pad: {
    paddingHorizontal: space.margin,
  },
  scrollContent: {
    paddingHorizontal: space.margin,
    paddingBottom: space.xl,
    flexGrow: 1,
  },
  footer: {
    gap: space.sm,
    paddingHorizontal: space.margin,
    paddingTop: space.sm,
  },
});
