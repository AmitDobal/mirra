import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { grid } from "@/theme/r5";
import { Button, Chip, Field, Sheet, Txt } from "@/ui/kit";

export type FormField = {
  readonly key: string;
  readonly label: string;
  readonly numeric?: boolean;
  readonly placeholder?: string;
};

export type FormChoice = {
  readonly key: string;
  readonly label: string;
  readonly options: readonly string[];
};

type Props = {
  readonly visible: boolean;
  readonly title: string;
  readonly submitLabel: string;
  readonly fields: readonly FormField[];
  readonly choice?: FormChoice;
  /** Starting values keyed by field/choice key (strings). */
  readonly initial: Readonly<Record<string, string>>;
  readonly onClose: () => void;
  readonly onSubmit: (values: Record<string, string>) => void;
};

/**
 * Small form on the r5 `Sheet`: text / number fields, one optional single-choice row, one
 * action in the sticky footer. The sheet body scrolls when the fields do not fit, and the
 * close button and backdrop are both reachable with VoiceOver (AMI-215).
 */
export const FormSheet = ({ visible, title, submitLabel, fields, choice, initial, onClose, onSubmit }: Props) => {
  const [values, setValues] = useState<Record<string, string>>({ ...initial });

  useEffect(() => {
    if (visible) setValues({ ...initial });
  }, [visible, initial]);

  const setValue = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = () => {
    onSubmit(values);
    onClose();
  };

  return (
    <Sheet visible={visible} title={title} onClose={onClose} footer={<Button label={submitLabel} onPress={handleSubmit} />}>
      {fields.map((field) => (
        <Field
          key={field.key}
          label={field.label}
          placeholder={field.placeholder}
          keyboardType={field.numeric ? "numeric" : "default"}
          value={values[field.key] ?? ""}
          onChangeText={(text) => setValue(field.key, text)}
        />
      ))}
      {choice ? (
        <View style={styles.group}>
          <Txt role="label">{choice.label}</Txt>
          <View style={styles.wrap}>
            {choice.options.map((option) => (
              <Chip
                key={option}
                label={option}
                selected={values[choice.key] === option}
                onPress={() => setValue(choice.key, option)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  group: { gap: grid.x2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
});
