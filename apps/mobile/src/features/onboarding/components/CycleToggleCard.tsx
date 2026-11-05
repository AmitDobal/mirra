import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { cycleToggleCopy as c } from "@/content/onboarding-flow";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

type Props = {
  readonly value: boolean;
  readonly onChange: (next: boolean) => void;
};

/**
 * Stitch S09c (female only): one optional switch, default off. It only adds a coach-context
 * line (arch §2.4): no dates, no tracking, no symptoms.
 */
export const CycleToggleCard = ({ value, onChange }: Props) => {
  const toggle = (next: boolean) => {
    haptics.select();
    onChange(next);
  };
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={c.label}
      accessibilityHint={c.hint}
      accessibilityState={{ checked: value }}
      onPress={() => toggle(!value)}
      style={styles.card}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{c.label}</Text>
        <Text style={styles.hint}>{c.hint}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={toggle}
        trackColor={{ false: color.surfaceContainerHighest, true: color.primaryContainer }}
        thumbColor={color.onSurface}
        ios_backgroundColor={color.surfaceContainerHighest}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: space.md,
    padding: space.md,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
    backgroundColor: color.surfaceContainerLow,
  },
  text: { flex: 1 },
  label: { fontFamily: font.headlineSemi, fontSize: 15, lineHeight: 20, color: color.onSurface },
  hint: {
    marginTop: 2,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
});
