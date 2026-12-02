import { Info } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

type Props = {
  /** One sentence (≤12 words). */
  readonly text: string;
  readonly accessibilityLabel?: string;
  /** `dark` on the lime hero, `light` on dark canvas. */
  readonly tone?: "dark" | "light";
  /** Optional lime pill under the sentence. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
};

/** `(i)` icon: tap opens a small sheet with one sentence (P8: explanations live behind it). */
export const InfoButton = ({ text, accessibilityLabel = "More info", tone = "light", action }: Props) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={12}
        onPress={() => setOpen(true)}
      >
        <Info size={18} color={tone === "dark" ? color.onPrimaryFixed : color.onSurfaceVariant} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={sx("flex-1 justify-end bg-black/40")}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={sx("gap-space-md rounded-t-lg bg-surface-container-low p-space-md pb-space-xl")}>
              <Text style={sx("font-body-medium text-body-lg text-on-surface")}>{text}</Text>
              {action ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    close();
                    action.onPress();
                  }}
                  style={sx("h-11 items-center justify-center rounded-full bg-primary-fixed")}
                >
                  <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>{action.label}</Text>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};
