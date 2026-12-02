import { Check } from "lucide-react-native";
import type { ComponentType } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius } from "@/theme/tokens";

/** Lucide icons and local SVG glyphs share these props. */
export type TileIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export type TileItem<Id extends string> = {
  readonly id: Id;
  readonly label: string;
  readonly Icon: TileIcon;
};

/** `md` = s07c / s09f (76 pt, 44 pt disc, 16 pt label); `sm` = s09h cuisine (64 pt, 36 pt disc). */
const SIZES = {
  md: { h: 76, disc: 44, icon: 22, label: 16, line: 20, pad: 14, gap: 12 },
  sm: { h: 64, disc: 36, icon: 18, label: 14, line: 18, pad: 12, gap: 10 },
} as const;

type Props<Id extends string> = {
  readonly items: readonly TileItem<Id>[];
  readonly isSelected: (id: Id) => boolean;
  readonly onToggle: (id: Id) => void;
  readonly size?: keyof typeof SIZES;
  /** Label face: Jakarta (s07c, s09h) or Space Grotesk (s09f diet). */
  readonly face?: "body" | "headline";
};

/**
 * Two-column multi-pick row tiles (Stitch s07c / s09f / s09h): surface-low card, 24 pt
 * radius, icon disc + label; picked = surface-high, 2 pt lime border, lime disc, check badge.
 * An odd last tile spans the row (s09f "Gluten-free"). Labels wrap to two lines, never cut.
 */
export const TileGrid = <Id extends string>({ items, isSelected, onToggle, size = "md", face = "body" }: Props<Id>) => {
  const s = SIZES[size];
  const rows: TileItem<Id>[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row.map((r) => r.id).join("-")} style={styles.row}>
          {row.map(({ id, label, Icon }) => {
            const on = isSelected(id);
            return (
              <Pressable
                key={id}
                accessibilityRole="checkbox"
                accessibilityLabel={label}
                accessibilityState={{ checked: on }}
                onPress={() => {
                  haptics.select();
                  onToggle(id);
                }}
                style={({ pressed }) => [
                  styles.tile,
                  { height: s.h, paddingHorizontal: s.pad, gap: s.gap },
                  on ? styles.on : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                <View
                  style={[styles.disc, { width: s.disc, height: s.disc }, on ? styles.discOn : null]}
                >
                  <Icon size={s.icon} color={on ? color.onPrimaryFixed : color.onSurfaceVariant} />
                </View>
                {/* One word never breaks mid-word: it shrinks to fit one line; phrases wrap. */}
                <Text
                  numberOfLines={label.includes(" ") ? 2 : 1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[styles.label, { fontSize: s.label, lineHeight: s.line }, face === "headline" ? styles.headline : null]}
                >
                  {label}
                </Text>
                {on ? (
                  <View style={styles.badge}>
                    <Check size={13} color={color.onPrimaryFixed} strokeWidth={3} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: 12 },
  row: { flexDirection: "row", gap: 12 },
  tile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  on: { borderWidth: 2, borderColor: color.primaryFixed, backgroundColor: color.surfaceContainerHigh },
  pressed: { transform: [{ scale: 0.97 }] },
  disc: {
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  discOn: { backgroundColor: color.primaryFixed },
  label: { flex: 1, paddingRight: 4, fontFamily: font.bodySemi, color: color.onSurface },
  headline: { fontFamily: font.headlineSemi, letterSpacing: 0.3 },
  badge: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
});
