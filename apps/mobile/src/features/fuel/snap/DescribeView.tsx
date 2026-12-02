import { X } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DESCRIBE } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { color, font } from "@/theme/tokens";
import { KEYBOARD_BEHAVIOR } from "@/ui/keyboard";
import { LimeCta } from "@/ui/LimeCta";

type Props = {
  readonly initial: string;
  readonly onSubmit: (text: string) => void;
  readonly onClose: () => void;
};

/** Describe-only entry: `Describe meal`, one field, 3 example chips, `Analyze`. */
export const DescribeView = ({ initial, onSubmit, onClose }: Props) => {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(initial);
  const ready = text.trim().length > 1;

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={styles.avoid}>
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
        <View style={sx("mb-6 flex-row items-center justify-between")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={DESCRIBE.close}
            onPress={onClose}
            hitSlop={8}
            style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}
          >
            <X size={20} color={color.onSurface} />
          </Pressable>
          <Text accessibilityRole="header" style={sx("font-headline-sm text-headline-sm text-on-surface")}>
            {DESCRIBE.title}
          </Text>
          <View style={sx("h-10 w-10")} />
        </View>

        <View style={sx("rounded-md border border-surface-container-high bg-surface-container-low p-4")}>
          <TextInput
            accessibilityLabel={DESCRIBE.title}
            autoFocus
            multiline
            value={text}
            onChangeText={setText}
            placeholder={DESCRIBE.placeholder}
            placeholderTextColor={color.onSurfaceVariant}
            style={styles.input}
          />
          <View style={sx("flex-row flex-wrap gap-space-sm")}>
            {DESCRIBE.examples.map((e) => (
              <Pressable
                key={e}
                accessibilityRole="button"
                onPress={() => setText(e)}
                style={sx("rounded-full bg-surface-container-high px-3 py-1.5")}
              >
                <Text style={sx("font-label-md text-label-md text-on-surface-variant")}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.spacer} />
        <LimeCta
          label={DESCRIBE.analyze}
          onPress={() => ready && onSubmit(text.trim())}
          style={ready ? undefined : styles.disabled}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  avoid: { flex: 1, backgroundColor: color.surface },
  root: { flex: 1, paddingHorizontal: 20 },
  input: {
    minHeight: 110,
    marginBottom: 12,
    textAlignVertical: "top",
    fontFamily: font.bodyMedium,
    fontSize: 17,
    lineHeight: 24,
    color: color.onSurface,
  },
  spacer: { flex: 1 },
  disabled: { opacity: 0.45 },
});
