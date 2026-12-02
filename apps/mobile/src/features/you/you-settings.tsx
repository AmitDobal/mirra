import type { LucideIcon } from "lucide-react-native";
import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";

/** 1 pt Stitch hairline. `sx("border")` sets no width, so cards spread this explicitly. */
export const line = StyleSheet.create({
  hair: { borderWidth: 1, borderColor: color.surfaceContainerHigh },
  outline: { borderWidth: 1, borderColor: color.outlineVariant },
});

/** s70 card: surface-container-low, radius 24, 1px surface-container-high hairline. */
export const Card = ({ children }: { children: ReactNode }) => (
  <View style={[sx("overflow-hidden rounded-md bg-surface-container-low"), line.hair]}>{children}</View>
);

export const Divider = () => <View style={sx("h-px bg-surface-container-high")} />;

/** s70 section header (`Trainer`, `Plan`): headline-sm, 12 pt above the content. */
export const SectionTitle = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={sx("mb-3 font-headline-semi text-headline-sm text-on-surface")}>
    {children}
  </Text>
);

/** s70 grey chip (`Gym`, `Soon`, body chips). */
export const Chip = ({ label, size = "sm" }: { label: string; size?: "sm" | "md" }) => (
  <View
    style={[
      sx("rounded-full bg-surface-container"),
      line.hair,
      size === "md" ? { paddingHorizontal: 14, paddingVertical: 6 } : { paddingHorizontal: 12, paddingVertical: 4 },
    ]}
  >
    <Text numberOfLines={1} style={sx(`font-label-md ${size === "md" ? "text-sm" : "text-label-md"} text-on-surface-variant`)}>
      {label}
    </Text>
  </View>
);

/** Lime switch used by every s70 toggle row. */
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
    trackColor={{ false: color.surfaceContainerHighest, true: color.primaryFixed }}
    thumbColor={value ? color.onPrimaryFixed : color.onSurfaceVariant}
  />
);

type IconRowProps = {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly tone?: "default" | "error";
  /** Right side: chip, switch, … */
  readonly right?: ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
};

/** s70 settings row: 52 pt, 32 pt icon square, title, optional right side + chevron when pressable. */
export const IconRow = ({ icon: Icon, title, tone = "default", right, onPress, accessibilityLabel }: IconRowProps) => {
  const ink = tone === "error" ? color.error : color.onSurface;
  const body = (
    <>
      <View style={sx("h-8 w-8 items-center justify-center rounded-[10px] bg-surface-container-high")}>
        <Icon size={18} color={ink} />
      </View>
      <Text numberOfLines={1} style={[sx("min-w-0 flex-1 font-body-medium text-body-md"), { color: ink }]}>
        {title}
      </Text>
      {right}
      {onPress && tone === "default" ? <ChevronRight size={18} color={color.outline} /> : null}
    </>
  );
  const row = sx("min-h-[52px] flex-row items-center gap-3 px-4 py-2");
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel ?? title} style={row}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [row, pressed ? sx("bg-surface-container") : null]}
    >
      {body}
    </Pressable>
  );
};

/** Title + detail + switch row. Kept for `features/alerts/AlertsToggle` (AMI-212 owns that file). */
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
  <View style={sx(`flex-row items-center justify-between p-4 ${disabled ? "opacity-60" : ""}`)}>
    <View style={sx("mr-3 flex-1")}>
      <Text style={sx("font-body-medium text-body-md text-on-surface")}>{title}</Text>
      <Text style={[sx("font-body text-body-sm text-on-surface-variant"), { marginTop: 2 }]}>{detail}</Text>
    </View>
    <LimeSwitch label={title} value={value} disabled={disabled} onChange={onChange} />
  </View>
);
