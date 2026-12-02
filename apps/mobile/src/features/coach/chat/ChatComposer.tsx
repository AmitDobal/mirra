import { ArrowUp, Lock, Mic } from "lucide-react-native";
import { useRef } from "react";
import { Pressable, StyleSheet, TextInput, type TextInputInstance, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { color, font, radius } from "@/theme/tokens";

/** Long pastes are capped client-side; the API clamps again. */
export const COMPOSER_MAX_LEN = 2000;
/** Input grows to ~4 lines, then scrolls inside the pill (keeps it above the keyboard on SE). */
const MAX_INPUT_H = 96;
const copy = planChatCopy.composer;

type Props = {
  readonly value: string;
  readonly onChange: (text: string) => void;
  readonly onSend: () => void;
  /** A proposal waits for Apply / Change: lock + "Reply after you decide…". */
  readonly locked: boolean;
  readonly canSend: boolean;
  readonly bottomInset: number;
};

/**
 * s65 composer: pill input (lock glyph while a proposal is pending), 40 pt mic and send
 * circles. Send turns lime once there is text and nothing is pending (AMI-171). The mic
 * opens the keyboard, whose own mic key dictates (no speech SDK yet).
 */
export const ChatComposer = ({ value, onChange, onSend, locked, canSend, bottomInset }: Props) => {
  const input = useRef<TextInputInstance>(null);
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 8) + 4 }]}>
      <View style={styles.pill}>
        {locked ? <Lock size={16} color={color.outline} strokeWidth={2} /> : null}
        <TextInput
          ref={input}
          accessibilityLabel={copy.inputLabel}
          accessibilityState={{ disabled: locked }}
          editable={!locked}
          placeholder={locked ? copy.locked : copy.placeholder}
          placeholderTextColor={color.outline}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSend}
          submitBehavior="submit"
          maxLength={COMPOSER_MAX_LEN}
          multiline
          returnKeyType="send"
          style={styles.input}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.mic}
        accessibilityHint={copy.micHint}
        accessibilityState={{ disabled: locked }}
        disabled={locked}
        hitSlop={4}
        onPress={() => input.current?.focus()}
        style={({ pressed }) => [styles.circle, pressed && styles.pressed]}
      >
        <Mic size={20} color={color.onSurface} strokeWidth={2} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.send}
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        hitSlop={4}
        onPress={onSend}
        style={({ pressed }) => [styles.circle, canSend && styles.sendReady, pressed && styles.pressed]}
      >
        <ArrowUp size={20} color={canSend ? color.onPrimaryFixed : color.onSurface} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 8,
    backgroundColor: color.surface,
  },
  pill: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: MAX_INPUT_H,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: font.body,
    fontSize: 13,
    lineHeight: 18,
    color: color.onSurface,
  },
  circle: {
    width: 40,
    height: 40,
    marginBottom: 4,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  sendReady: { backgroundColor: color.primaryFixed, borderColor: color.primaryFixed },
  pressed: { transform: [{ scale: 0.95 }] },
});
