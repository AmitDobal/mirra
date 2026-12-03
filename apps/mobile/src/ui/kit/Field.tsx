import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { grid, layout, radii, text, tone } from "@/theme/r5";

type Props = Omit<TextInputProps, "style" | "placeholderTextColor"> & {
  /** Caps label above the input; also the VoiceOver name. */
  readonly label: string;
  /** Unit shown inside the field on the right (`g`, `kcal`). */
  readonly unit?: string;
};

/**
 * Text field (spec r5-revamp §1 `field`): caps label, 56 pt filled input, optional unit.
 * No border, no outline: the fill is the affordance.
 */
export const Field = ({ label, unit, ...input }: Props) => (
  <View style={styles.stack}>
    <Text maxFontSizeMultiplier={1.3} style={[text.label, { color: tone.textMuted }]}>
      {label}
    </Text>
    <View style={styles.box}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={tone.textMuted}
        maxFontSizeMultiplier={1.3}
        returnKeyType="done"
        {...input}
        style={styles.input}
      />
      {unit ? (
        <Text maxFontSizeMultiplier={1.3} style={[text.bodySm, { color: tone.textMuted }]}>
          {unit}
        </Text>
      ) : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  stack: { gap: grid.x2 },
  box: {
    minHeight: layout.cta,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x4,
    backgroundColor: tone.field,
  },
  input: {
    minWidth: 0,
    flex: 1,
    padding: 0,
    fontFamily: text.body.fontFamily,
    fontSize: text.body.fontSize,
    color: tone.text,
  },
});
