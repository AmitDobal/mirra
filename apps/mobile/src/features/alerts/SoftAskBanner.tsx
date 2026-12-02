import { Bell, X } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { color, font, radius, space, type } from "@/theme/tokens";
import { InfoButton, PressCard } from "@/ui/visual";

type Props = {
  readonly onEnable: () => void;
  readonly onNotNow: () => void;
  /** Inbox row shows the `x`; the Today sheet hides it and shows a `Not now` button instead. */
  readonly showClose?: boolean;
};

/**
 * s69 one-line soft ask: lime bell, `Turn on alerts`, `(i)` for the old footer, Enable, `x`.
 * Sheet variant (Today, already a modal) shows that sentence inline instead of stacking a
 * second modal behind the `(i)`.
 */
export const SoftAskBanner = ({ onEnable, onNotNow, showClose = true }: Props) => (
  <View style={[styles.card, !showClose && styles.sheet]}>
    <View style={styles.row}>
      <View style={styles.bell} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Bell size={20} color={color.onPrimaryFixed} />
      </View>
      <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {ALERTS.softAsk}
      </Text>
      {showClose ? (
        <>
          <InfoButton text={ALERTS.softAskInfo} accessibilityLabel={ALERTS.softAskInfoA11y} />
          <PressCard accessibilityLabel={ALERTS.enable} onPress={onEnable} style={styles.enable}>
            <Text style={styles.enableText}>{ALERTS.enable}</Text>
          </PressCard>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ALERTS.dismissA11y}
            onPress={onNotNow}
            hitSlop={8}
            style={styles.close}
          >
            <X size={16} color={color.onSurfaceVariant} />
          </Pressable>
        </>
      ) : null}
    </View>
    {showClose ? null : <Text style={styles.info}>{ALERTS.softAskInfo}</Text>}
    {showClose ? null : (
      <View style={styles.actions}>
        <PressCard accessibilityLabel={ALERTS.enable} onPress={onEnable} style={styles.enableWide} outerStyle={styles.grow}>
          <Text style={styles.enableWideText}>{ALERTS.enable}</Text>
        </PressCard>
        <Pressable accessibilityRole="button" accessibilityLabel={ALERTS.notNow} onPress={onNotNow} hitSlop={8} style={styles.notNow}>
          <Text style={styles.notNowText}>{ALERTS.notNow}</Text>
        </Pressable>
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    justifyContent: "center",
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  sheet: { paddingVertical: space.md, gap: space.md },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  bell: {
    width: 40,
    height: 40,
    marginRight: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  label: {
    flexShrink: 1,
    fontFamily: font.headlineSemi,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    color: color.onSurface,
  },
  enable: {
    marginLeft: "auto",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  enableText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onPrimaryFixed },
  close: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radius.full },
  info: { fontFamily: font.body, fontSize: type.bodyMd.size, lineHeight: type.bodyMd.line, color: color.onSurfaceVariant },
  actions: { flexDirection: "row", alignItems: "center", gap: space.md },
  grow: { flex: 1 },
  enableWide: {
    height: space.touch,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  enableWideText: { fontFamily: font.labelBold, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onPrimaryFixed },
  notNow: { height: space.touch, justifyContent: "center", paddingHorizontal: space.sm },
  notNowText: { fontFamily: font.label, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onSurfaceVariant },
});
