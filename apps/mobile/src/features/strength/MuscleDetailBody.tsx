import { StyleSheet, Text, View } from "react-native";

import { strengthCopy } from "@/content/strength";
import { TierBadge } from "@/features/strength-ui";
import { exercisePhoto } from "@/features/today/exercise-photo";
import { grid, layout, text } from "@/theme/r5";
import { Card, ListRow, ProgressFill, Txt, cardInk } from "@/ui/kit";
import { PhotoThumb } from "@/ui/visual/PhotoThumb";

import type { MuscleDetailView } from "./strength-view";

const ink = cardInk("lilac");

/**
 * Muscle sheet body: bar to the next step, the lilac `Next` target, then the lifts that feed
 * this muscle. The sheet hugs this content, so the footnote sits right under the last row
 * instead of at the bottom of a full-height panel (audit P-06).
 */
export const MuscleDetailBody = ({ view }: { readonly view: MuscleDetailView }) => (
  <View style={styles.root}>
    {view.progress ? (
      <View style={styles.block}>
        <View style={styles.between}>
          <Txt role="label">{view.progress.label}</Txt>
          <Txt role="buttonSm" ink="accent">{`${view.progress.pct}%`}</Txt>
        </View>
        <ProgressFill value={view.progress.pct} target={100} accessibilityLabel={`${view.progress.label} ${view.progress.pct}%`} />
      </View>
    ) : null}
    {view.next ? (
      <Card tone="lilac">
        <View accessible accessibilityRole="text" accessibilityLabel={`${strengthCopy.nextEyebrow}: ${view.next.exercise}, ${view.next.display}`}>
          <Txt role="label" color={ink.muted}>
            {strengthCopy.nextEyebrow}
          </Txt>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.3} style={[text.metricLg, { color: ink.strong }]}>
            {view.next.display}
          </Text>
          <Txt role="bodySm" color={ink.muted} numberOfLines={1}>
            {view.next.exercise}
          </Txt>
        </View>
      </Card>
    ) : null}
    {view.note ? <Txt role="body">{view.note}</Txt> : null}
    {view.contributors.length > 0 ? (
      <View style={styles.block}>
        <Txt role="label">{strengthCopy.liftsTitle}</Txt>
        <View>
          {view.contributors.map((c, i) => (
            <ListRow
              key={c.id}
              leading={<PhotoThumb source={exercisePhoto(c.name, i)} size={layout.control} accessibilityLabel={c.name} />}
              title={c.name}
              sub={c.detail ?? undefined}
              trailing={<TierBadge tier={c.place?.tier ?? null} division={c.place?.division ?? null} size="sm" pt={28} pips="none" />}
            />
          ))}
        </View>
      </View>
    ) : null}
    <Txt role="bodySm" ink="muted" center>
      {strengthCopy.footnote}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  root: { gap: grid.x4 },
  block: { gap: grid.x2 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x2 },
});
