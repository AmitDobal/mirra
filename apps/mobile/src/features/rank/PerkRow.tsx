import { ChevronRight, Gift } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { rankCopy } from "@/content/rank";
import { sx } from "@/theme/sx";
import { color, font, radius, space, type } from "@/theme/tokens";
import { PressCard } from "@/ui/visual";

type Props = {
  readonly line: string;
  /** One sentence shown in the sheet on tap. */
  readonly blurb: string;
};

/** s61 next-perk row (gift, perk, chevron); tap opens the tier blurb in a small sheet. */
export const PerkRow = ({ line, blurb }: Props) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <PressCard accessibilityLabel={rankCopy.perkA11y(line)} onPress={() => setOpen(true)} style={styles.row}>
        <View style={styles.icon}>
          <Gift size={20} color={color.onSurface} />
        </View>
        <Text style={styles.line} numberOfLines={1}>
          {line}
        </Text>
        <ChevronRight size={20} color={color.onSurfaceVariant} />
      </PressCard>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        {/* Backdrop as a sibling so VoiceOver can reach the sheet text (see ui/visual/InfoButton). */}
        <View style={sx("flex-1 justify-end")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={[StyleSheet.absoluteFill, sx("bg-black/40")]}
          />
          <View style={sx("gap-space-md rounded-t-lg bg-surface-container-low p-space-md pb-space-xl")}>
            <Text style={styles.sheetTitle}>{line}</Text>
            <Text style={sx("font-body-medium text-body-lg text-on-surface-variant")}>{blurb}</Text>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    height: 64,
    paddingHorizontal: space.md,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.DEFAULT,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  line: { flex: 1, fontFamily: font.labelBold, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onSurface },
  sheetTitle: { fontFamily: font.headlineSemi, fontSize: type.headlineSm.size, lineHeight: type.headlineSm.line, color: color.onSurface },
});
