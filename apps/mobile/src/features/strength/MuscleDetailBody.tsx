import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { strengthCopy } from "@/content/strength";
import { TierBadge } from "@/features/strength-ui";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { color, font, radius, space, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useFillOnMount } from "@/ui/motion";
import { PhotoThumb } from "@/ui/visual";

import type { MuscleDetailView } from "./strength-view";

/** 8 pt bar that fills from 0 on open (500 ms, reduced motion: instant). */
const ProgressBar = ({ pct }: { readonly pct: number }) => {
  const { style } = useFillOnMount(pct);
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
};

/** s59 body under the sheet header: TO bar, lime NEXT card, lifts with photo thumbs, one footnote. */
export const MuscleDetailBody = ({ view }: { readonly view: MuscleDetailView }) => (
  <View style={styles.root}>
    <View>
      {view.progress ? (
        <View style={styles.progress}>
          <View style={styles.progressRow}>
            <CapsLabel>{view.progress.label}</CapsLabel>
            <Text style={styles.progressPct}>{`${view.progress.pct}%`}</Text>
          </View>
          <ProgressBar pct={view.progress.pct} />
        </View>
      ) : null}

      {view.next ? (
        <View style={styles.next}>
          <CapsLabel tone="dark">{strengthCopy.nextEyebrow}</CapsLabel>
          <Text style={styles.nextValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {view.next.display}
          </Text>
          <Text style={styles.nextLine} numberOfLines={1}>
            {view.next.exercise}
          </Text>
        </View>
      ) : null}

      {view.note ? <Text style={styles.note}>{view.note}</Text> : null}

      {view.contributors.length > 0 ? (
        <>
          <CapsLabel style={styles.sectionLabel}>{strengthCopy.liftsTitle}</CapsLabel>
          <View style={styles.rows}>
            {view.contributors.map((c, i) => (
              <View key={c.id} style={styles.row}>
                <PhotoThumb source={exercisePhoto(c.name, i)} size={40} accessibilityLabel={c.name} />
                <View style={styles.rowText}>
                  <Text numberOfLines={1} style={styles.rowName}>
                    {c.name}
                  </Text>
                  {c.detail ? (
                    <Text numberOfLines={1} style={styles.rowDetail}>
                      {c.detail}
                    </Text>
                  ) : null}
                </View>
                <TierBadge tier={c.place?.tier ?? null} division={c.place?.division ?? null} size="sm" pt={28} pips="none" />
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>

    <Text style={styles.footnote}>{strengthCopy.footnote}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "space-between" },
  progress: { marginBottom: space.md },
  progressRow: { marginBottom: space.sm, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  progressPct: { fontVariant: ["tabular-nums"], fontFamily: font.label, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.primaryFixed },
  track: { height: 8, borderRadius: radius.full, overflow: "hidden", backgroundColor: color.surfaceContainerHighest },
  fill: { height: "100%", borderRadius: radius.full, backgroundColor: color.primaryFixed },
  next: { marginBottom: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: color.primaryFixed },
  nextValue: {
    marginVertical: 2,
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    letterSpacing: type.displayLg.tracking * type.displayLg.size,
    color: color.onPrimaryFixed,
  },
  nextLine: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: color.onPrimaryFixed },
  note: { marginBottom: space.md, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  sectionLabel: { marginBottom: 10 },
  rows: { gap: 10 },
  row: {
    height: 56,
    paddingHorizontal: 14,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.DEFAULT,
    backgroundColor: color.surfaceContainerLow,
  },
  rowText: { flex: 1, minWidth: 0 },
  rowName: { fontFamily: font.label, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onSurface },
  rowDetail: { fontFamily: font.body, fontSize: type.bodySm.size, lineHeight: type.bodySm.line, color: color.onSurfaceVariant },
  footnote: {
    marginTop: space.xl,
    textAlign: "center",
    fontFamily: font.body,
    fontSize: 14,
    lineHeight: 20,
    color: color.onSurfaceVariant,
  },
});
