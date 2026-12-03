import type { ReactNode, Ref } from "react";
import {
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { layout, tone } from "@/theme/r5";
import { KEYBOARD_BEHAVIOR } from "@/ui/keyboard";

import { useDockInFlow } from "./dock-flow";
import { screenLayout } from "./layout-model";

type Props = {
  readonly children: ReactNode;
  /** Fixed row above the scroll body (back, title, close). Never scrolls, never overlaps. */
  readonly header?: ReactNode;
  /** Sticky CTA zone below the scroll body. One primary action lives here. */
  readonly footer?: ReactNode;
  /** The floating tab dock is visible (tab screens). */
  readonly dock?: boolean;
  /** False for fixed screens (live workout HUD). Default true. */
  readonly scroll?: boolean;
  readonly onRefresh?: () => void | Promise<void>;
  readonly refreshing?: boolean;
  readonly scrollRef?: Ref<ScrollViewInstance>;
};

/**
 * The one screen shell (spec r5-revamp §3). Layout is a column: header, body, footer.
 * Each part is in normal flow, so nothing can sit on top of anything else. One scroll
 * container per screen; the footer rides above the keyboard.
 */
export const Screen = ({
  children,
  header,
  footer,
  dock = false,
  scroll = true,
  onRefresh,
  refreshing = false,
  scrollRef,
}: Props) => {
  const insets = useSafeAreaInsets();
  const dockInFlow = useDockInFlow();
  const l = screenLayout({ insets, hasHeader: Boolean(header), hasFooter: Boolean(footer), dock, dockInFlow });
  const bodyPad = { paddingTop: l.bodyTop, paddingBottom: l.bodyBottom, paddingHorizontal: layout.margin };

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={styles.root}>
      <View style={[styles.root, { paddingTop: l.topPad }]}>
        {header ? <View style={styles.header}>{header}</View> : null}
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={[styles.grow, bodyPad]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void onRefresh()}
                  tintColor={tone.accent}
                  colors={[tone.accent]}
                  progressBackgroundColor={tone.cardRaised}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, bodyPad]}>{children}</View>
        )}
        {footer ? <View style={[styles.footer, { paddingBottom: l.footerBottom }]}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tone.canvas },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  header: {
    minHeight: layout.tapMin,
    justifyContent: "center",
    paddingHorizontal: layout.margin,
    paddingBottom: layout.gutter,
  },
  footer: {
    gap: layout.gutter,
    paddingHorizontal: layout.margin,
    paddingTop: layout.gutter,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: tone.hairline,
    backgroundColor: tone.canvas,
  },
});
