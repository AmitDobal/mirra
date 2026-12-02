import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { color } from "@/theme/tokens";

const TONES = {
  lime: { bg: color.primaryFixed, fg: color.onPrimaryFixed },
  lilac: { bg: color.secondaryContainer, fg: color.secondary },
  crimson: { bg: color.streakFireDeep, fg: color.tertiaryFixed },
  neutral: { bg: color.surfaceContainerHigh, fg: color.onSurface },
} as const;

type Props = {
  readonly icon: LucideIcon;
  readonly tone?: keyof typeof TONES;
  readonly size?: number;
};

/** Tinted rounded square holding one icon (P3: icons replace label words). */
export const IconTile = ({ icon: Icon, tone = "neutral", size = 44 }: Props) => (
  <View style={[styles.box, { width: size, height: size, backgroundColor: TONES[tone].bg }]}>
    <Icon size={Math.round(size * 0.5)} color={TONES[tone].fg} />
  </View>
);

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center", borderRadius: 16 },
});
