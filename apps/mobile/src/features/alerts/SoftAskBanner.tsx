import { Bell, X } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, Txt } from "@/ui/kit";

type Props = {
  readonly onEnable: () => void;
  readonly onNotNow: () => void;
  /** Inbox card shows the `x`; the Today sheet hides it and shows a `Not now` button instead. */
  readonly showClose?: boolean;
};

/**
 * Soft ask (r5): bell, `Turn on alerts`, the one sentence that says what it does, `Enable`.
 * The inbox card closes with a 44 pt `x`; the Today sheet has `Not now` under the button.
 */
export const SoftAskBanner = ({ onEnable, onNotNow, showClose = true }: Props) => (
  <Card style={styles.card}>
    <View style={styles.row}>
      <View style={styles.bell} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Bell size={22} color={tone.onAccent} />
      </View>
      <View style={styles.copy}>
        <Txt role="subhead" header>
          {ALERTS.softAsk}
        </Txt>
        <Txt role="bodySm" ink="muted">
          {ALERTS.softAskInfo}
        </Txt>
      </View>
      {showClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ALERTS.dismissA11y}
          onPress={onNotNow}
          style={({ pressed }) => [styles.close, pressed ? styles.pressed : null]}
        >
          <X size={20} color={tone.textMuted} />
        </Pressable>
      ) : null}
    </View>
    <Button size="md" label={ALERTS.enable} onPress={onEnable} />
    {showClose ? null : <Button variant="ghost" size="md" label={ALERTS.notNow} onPress={onNotNow} />}
  </Card>
);

const styles = StyleSheet.create({
  card: { gap: grid.x3 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: grid.x3 },
  bell: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.accent,
  },
  copy: { minWidth: 0, flex: 1, gap: 2 },
  close: {
    width: layout.tapMin,
    height: layout.tapMin,
    marginTop: -grid.x2,
    marginRight: -grid.x2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
  },
  pressed: { backgroundColor: tone.cardRaised },
});
