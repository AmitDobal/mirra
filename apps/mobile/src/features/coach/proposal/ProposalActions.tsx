import { Check } from "lucide-react-native";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { planChatCopy } from "@/content/plan-chat";
import { color, font, radius } from "@/theme/tokens";
import { usePressScale } from "@/ui/motion";

type Props = {
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

const copy = planChatCopy.card;

/** s65 footer: outline `Change` (40%) + lime `Apply` with a check (60%). */
export const ProposalActions = ({ applying, onApply, onChange }: Props) => {
  const press = usePressScale();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.change}
        accessibilityState={{ disabled: applying }}
        disabled={applying}
        onPress={onChange}
        style={({ pressed }) => [styles.btn, styles.change, (pressed || applying) && styles.dim]}
      >
        <Text style={styles.changeText}>{copy.change}</Text>
      </Pressable>
      <Animated.View style={[styles.applyWrap, press.style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.apply}
          accessibilityState={{ busy: applying, disabled: applying }}
          disabled={applying}
          onPress={onApply}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          style={[styles.btn, styles.apply]}
        >
          {applying ? (
            <ActivityIndicator size="small" color={color.onPrimaryFixed} />
          ) : (
            <Check size={16} color={color.onPrimaryFixed} strokeWidth={3} />
          )}
          <Text style={styles.applyText}>{applying ? copy.applying : copy.apply}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  btn: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radius.full,
  },
  change: {
    flex: 2,
    borderWidth: 1,
    borderColor: color.outlineVariant,
    backgroundColor: color.surfaceContainerLow,
  },
  applyWrap: { flex: 3 },
  apply: { backgroundColor: color.primaryFixed },
  dim: { opacity: 0.6 },
  changeText: { fontFamily: font.headlineSemi, fontSize: 13, lineHeight: 18, color: color.onSurface },
  applyText: { fontFamily: font.headline, fontSize: 13, lineHeight: 18, color: color.onPrimaryFixed },
});
