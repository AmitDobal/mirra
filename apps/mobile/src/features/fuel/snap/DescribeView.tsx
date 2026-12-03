import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { DESCRIBE } from "@/content/meal-snap";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Button, Chip, Enter, Screen, ScreenHeader, Txt } from "@/ui/kit";

type Props = {
  readonly initial: string;
  readonly onSubmit: (text: string) => void;
  readonly onClose: () => void;
};

/**
 * Describe a meal: one field, three examples, `Analyze` in the sticky zone (rides above the
 * keyboard). `Analyze` is the explicit tap that runs the AI estimate (Pro only, AMI-224).
 */
export const DescribeView = ({ initial, onSubmit, onClose }: Props) => {
  const [value, setValue] = useState(initial);
  const ready = value.trim().length > 1;

  return (
    <Screen
      header={<ScreenHeader variant="modal" title={DESCRIBE.title} onBack={onClose} backLabel={DESCRIBE.close} />}
      footer={<Button label={DESCRIBE.analyze} disabled={!ready} onPress={() => onSubmit(value.trim())} />}
    >
      <View style={styles.sections}>
        <Enter index={0}>
          <TextInput
            accessibilityLabel={DESCRIBE.title}
            autoFocus
            multiline
            value={value}
            onChangeText={setValue}
            maxLength={400}
            maxFontSizeMultiplier={1.3}
            placeholder={DESCRIBE.placeholder}
            placeholderTextColor={tone.textMuted}
            style={styles.input}
          />
        </Enter>
        <Enter index={1} style={styles.group}>
          <Txt role="label">Or pick one</Txt>
          <View style={styles.wrap}>
            {DESCRIBE.examples.map((e) => (
              <Chip key={e} label={e} selected={value === e} onPress={() => setValue(e)} />
            ))}
          </View>
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  group: { gap: layout.gutter },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  input: {
    ...text.body,
    minHeight: 120,
    borderRadius: radii.tile,
    padding: grid.x4,
    textAlignVertical: "top",
    backgroundColor: tone.field,
    color: tone.text,
  },
});
