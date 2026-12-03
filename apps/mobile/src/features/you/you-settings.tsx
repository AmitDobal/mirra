import type { LucideIcon } from "lucide-react-native";
import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";

/** Grouped settings card: one dark surface, rows split by hairlines. */
export const Card = ({ children }: { children: ReactNode }) => <View style={styles.card}>{children}</View>;

export const Divider = () => <View style={styles.divider} />;

/** Section header (`Trainer`, `Plan`, `Settings`). */
export const SectionTitle = ({ children }: { children: string }) => (
  <Txt role="heading" header style={styles.section}>
    {children}
  </Txt>
);

/** Value tag on a row (`Gym`, `Soon`, `Pro`). */
export const Chip = ({ label }: { label: string; size?: "sm" | "md" }) => <Tag label={label} />;

/** Lime switch used by every toggle row. */
export const LimeSwitch = ({
  label,
  value,
  disabled = false,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) => (
  <Switch
    accessibilityLabel={label}
    accessibilityState={{ disabled, checked: value }}
    disabled={disabled}
    value={value}
    onValueChange={onChange}
    trackColor={{ false: tone.field, true: tone.accent }}
    thumbColor={value ? tone.onAccent : tone.textMuted}
  />
);

type IconRowProps = {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly tone?: "default" | "error";
  /** Right side: tag, switch, … */
  readonly right?: ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
};

/** Settings row: 56 pt, 40 pt icon circle, title, optional right side + chevron when tappable. */
export const IconRow = ({ icon: Icon, title, tone: t = "default", right, onPress, accessibilityLabel }: IconRowProps) => {
  const ink = t === "error" ? tone.danger : tone.text;
  const body = (
    <>
      <View style={styles.icon}>
        <Icon size={20} color={ink} />
      </View>
      <Txt role="body" color={ink} numberOfLines={1} style={styles.flex}>
        {title}
      </Txt>
      {right}
      {onPress && t === "default" ? <ChevronRight size={20} color={tone.textMuted} /> : null}
    </>
  );
  if (!onPress) {
    return (
      <View accessible={!right} accessibilityLabel={accessibilityLabel ?? title} style={styles.row}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      {body}
    </Pressable>
  );
};

/** Title + detail + switch row. Kept for `features/alerts/AlertsToggle`. */
export const ToggleRow = ({
  title,
  detail,
  value,
  onChange,
  disabled = false,
}: {
  title: string;
  detail: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <View style={[styles.row, disabled ? styles.dim : null]}>
    <View style={styles.flex}>
      <Txt role="body" ink="strong">
        {title}
      </Txt>
      <Txt role="bodySm" ink="muted">
        {detail}
      </Txt>
    </View>
    <LimeSwitch label={title} value={value} disabled={disabled} onChange={onChange} />
  </View>
);

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radii.tile,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: grid.x4 + 40 + grid.x3, backgroundColor: tone.hairline },
  section: { marginBottom: layout.gutter },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingHorizontal: grid.x4, paddingVertical: grid.x2 },
  pressed: { backgroundColor: tone.cardRaised },
  dim: { opacity: 0.6 },
  flex: { minWidth: 0, flex: 1 },
  icon: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: tone.cardRaised },
});
