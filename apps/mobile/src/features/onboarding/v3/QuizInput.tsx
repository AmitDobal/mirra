import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { grid, layout, radii, text, tone } from "@/theme/r5";

type Props = Pick<
  TextInputProps,
  "value" | "onChangeText" | "placeholder" | "maxLength" | "autoFocus" | "accessibilityLabel"
>;

/**
 * The one free-text field on quiz steps ("Or type it…", "Other"): 56 pt pill on the `field`
 * surface, 16 pt text. Never grows; the `Screen` footer rides above the keyboard.
 */
export const QuizInput = (props: Props) => (
  <TextInput
    {...props}
    placeholderTextColor={tone.textMuted}
    returnKeyType="done"
    maxFontSizeMultiplier={1.3}
    style={styles.input}
  />
);

const styles = StyleSheet.create({
  input: {
    ...text.body,
    // A set lineHeight clips the caret on iOS single-line inputs.
    lineHeight: undefined,
    height: layout.cta,
    paddingHorizontal: grid.x5,
    borderRadius: radii.pill,
    backgroundColor: tone.field,
    color: tone.text,
  },
});
