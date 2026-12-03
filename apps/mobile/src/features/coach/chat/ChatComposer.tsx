import { ArrowUp, Lock } from "lucide-react-native";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";

import { planChatCopy } from "@/content/plan-chat";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { usePressScale } from "@/ui/motion";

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
};

/**
 * Composer (r5): one field and one 48 pt send button. Lives in the `Screen` footer, so it
 * rides above the keyboard and never overlaps the thread. Send turns lime once there is
 * text and nothing is pending (AMI-171).
 */
export const ChatComposer = ({ value, onChange, onSend, locked, canSend }: Props) => {
  const press = usePressScale();
  return (
    <View style={styles.bar}>
      <View style={styles.pill}>
        {locked ? <Lock size={16} color={tone.textMuted} strokeWidth={2} /> : null}
        <TextInput
          accessibilityLabel={copy.inputLabel}
          accessibilityState={{ disabled: locked }}
          editable={!locked}
          placeholder={locked ? copy.locked : copy.placeholder}
          placeholderTextColor={tone.textMuted}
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
      <Animated.View style={press.style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.send}
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={onSend}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          style={[styles.send, canSend ? styles.sendReady : null]}
        >
          <ArrowUp size={22} color={canSend ? tone.onAccent : tone.textMuted} strokeWidth={2.5} />
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "flex-end", gap: grid.x2 },
  pill: {
    flex: 1,
    minHeight: layout.control,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    paddingHorizontal: grid.x4,
    borderRadius: radii.hero,
    backgroundColor: tone.field,
  },
  input: {
    ...text.body,
    flex: 1,
    minHeight: layout.control,
    maxHeight: MAX_INPUT_H,
    paddingTop: grid.x3,
    paddingBottom: grid.x3,
    color: tone.text,
  },
  send: {
    width: layout.control,
    height: layout.control,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  sendReady: { backgroundColor: tone.accent },
});
