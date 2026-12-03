import { X } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { grid, layout, radii, tone } from "@/theme/r5";
import { KEYBOARD_BEHAVIOR } from "@/ui/keyboard";
import { DUR, EASE } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { sheetStack } from "./sheet-stack";
import { Txt } from "./Txt";

type Props = {
  readonly visible: boolean;
  readonly onClose: () => void;
  /** Sheet title, also read by VoiceOver for the close and dismiss buttons. */
  readonly title: string;
  readonly children: ReactNode;
  /** Sticky action row under the content (one primary button). */
  readonly footer?: ReactNode;
  /** Keep the newest content in view when the body grows (a chat thread). */
  readonly followEnd?: boolean;
  /**
   * Runs once the sheet has left the screen and its Modal is gone. Start navigation or the
   * next sheet from here, never in the same tick as `onClose`: two Modals in transition at
   * once leave the next one with an empty accessibility tree.
   */
  readonly onClosed?: () => void;
};

const drawer = Easing.bezier(...EASE.drawer);

/**
 * Bottom sheet (spec r5-revamp §4.6). Hugs its content, never taller than 85% of the
 * screen (then the body scrolls). Slides from the bottom edge and leaves the same way;
 * reduced motion fades only. Title row with a 44 pt close button is always visible.
 */
export const Sheet = ({ visible, onClose, title, children, footer, followEnd = false, onClosed }: Props) => {
  const bodyRef = useRef<ScrollViewInstance>(null);
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const t = useSharedValue(0);
  const live = useRef({ onClose, visible });

  useEffect(() => {
    live.current = { onClose, visible };
  });

  // AMI-231: mounted sheets (open or sliding out) block root modals; see `sheet-stack.ts`.
  useEffect(() => {
    if (!mounted) return undefined;
    return sheetStack.register({ close: () => live.current.onClose(), isVisible: () => live.current.visible });
  }, [mounted]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      t.value = withTiming(1, { duration: reduced ? DUR.quick : DUR.settle, easing: drawer });
      return;
    }
    t.value = withTiming(0, { duration: reduced ? DUR.quick : DUR.enter, easing: drawer }, (done) => {
      if (done) runOnJS(setMounted)(false);
    });
  }, [visible, reduced, t]);

  // After the commit that removed the Modal: tell the owner it is safe to move on.
  const wasMounted = useRef(mounted);
  useEffect(() => {
    if (wasMounted.current && !mounted) onClosed?.();
    wasMounted.current = mounted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const backdrop = useAnimatedStyle(() => ({ opacity: t.value }));
  const panel = useAnimatedStyle(() => ({
    opacity: reduced ? t.value : 1,
    transform: [{ translateY: reduced ? 0 : (1 - t.value) * height }],
  }));

  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={styles.root}>
        {/* Backdrop is a sibling of the panel: an accessible parent would hide the sheet from VoiceOver. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, backdrop]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Close ${title}`}
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[styles.panel, { maxHeight: height * 0.85, paddingBottom: Math.max(insets.bottom, layout.footerMin) }, panel]}
        >
          <View style={styles.grabber} />
          <View style={styles.head}>
            <Txt role="heading" header fit style={styles.title}>
              {title}
            </Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Close ${title}`}
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed ? styles.closePressed : null]}
            >
              <X size={20} color={tone.text} />
            </Pressable>
          </View>
          <ScrollView
            ref={bodyRef}
            onContentSizeChange={followEnd ? () => bodyRef.current?.scrollToEnd({ animated: !reduced }) : undefined}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: tone.scrim },
  panel: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    backgroundColor: tone.card,
    paddingTop: grid.x2,
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: tone.field },
  head: {
    minHeight: layout.tapMin,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    paddingHorizontal: layout.margin,
    paddingTop: grid.x3,
  },
  title: { flex: 1 },
  close: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  closePressed: { opacity: 0.7 },
  body: { flexGrow: 0 },
  bodyContent: { paddingHorizontal: layout.margin, paddingTop: grid.x4, paddingBottom: grid.x4, gap: grid.x3 },
  footer: { paddingHorizontal: layout.margin, paddingTop: grid.x3, gap: grid.x3 },
});
