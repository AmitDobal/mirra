import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { cacheMediaContent, type Meal } from "@/lib/api";
import { formatLocalDateTime } from "@/lib/datetime";
import { errorMessage, logger } from "@/lib/logger";
import { grid, radii, tone } from "@/theme/r5";
import { Sheet, Txt } from "@/ui/kit";

import { ingredientMeta, microsOf, slotLabelOf } from "./meal-log-detail-model";
import { MacroCells } from "./parts/MacroCells";

type Props = {
  readonly meal: Meal | null;
  readonly onClose: () => void;
};

/** Authenticated meal photo (`mediaId`) → cached file; null when absent or unreachable. */
const useMealPhoto = (mediaId: string | null | undefined): string | null => {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    setUri(null);
    if (!mediaId) return;
    let live = true;
    cacheMediaContent(mediaId)
      .then((u) => live && setUri(u))
      .catch((err) => logger.warn("meal.detail.photo_failed", { message: errorMessage(err) }));
    return () => {
      live = false;
    };
  }, [mediaId]);
  return uri;
};

const Line = ({ name, value }: { readonly name: string; readonly value: string }) => (
  <View style={styles.line}>
    <Txt role="body" numberOfLines={2} style={styles.flex}>
      {name}
    </Txt>
    <Txt role="bodySm" ink="muted">
      {value}
    </Txt>
  </View>
);

/**
 * Logged-meal detail on the r5 `Sheet`: when, the four numbers, extra nutrients, items,
 * warnings, photo. The sheet keeps its last meal while it slides out.
 */
export const MealLogDetailSheet = ({ meal, onClose }: Props) => {
  const [shown, setShown] = useState<Meal | null>(meal);
  useEffect(() => {
    if (meal) setShown(meal);
  }, [meal]);
  const photo = useMealPhoto(shown?.mediaId);
  if (!shown) return null;
  const micros = microsOf(shown);
  const ingredients = shown.ingredients ?? [];
  const warnings = shown.warnings ?? [];

  return (
    <Sheet visible={meal !== null} title={shown.name} onClose={onClose}>
      <Txt role="bodySm" ink="muted">
        {`${slotLabelOf(shown)} · ${formatLocalDateTime(shown.eatenAt)}`}
      </Txt>
      {photo ? (
        <Image source={{ uri: photo }} accessibilityLabel={`Photo of ${shown.name}`} resizeMode="cover" style={styles.photo} />
      ) : null}
      <MacroCells
        cells={[
          { label: "kcal", value: shown.kcal > 0 ? shown.kcal.toLocaleString("en-US") : "Not set" },
          { label: "protein", value: `${Math.round(shown.proteinG)} g` },
          { label: "carbs", value: `${Math.round(shown.carbsG)} g` },
          { label: "fat", value: `${Math.round(shown.fatG)} g` },
        ]}
      />
      {micros.length > 0 ? (
        <View style={styles.group}>
          <Txt role="label">Nutrients</Txt>
          {micros.map((m) => (
            <Line key={m.label} name={m.label} value={m.value} />
          ))}
        </View>
      ) : null}
      {ingredients.length > 0 ? (
        <View style={styles.group}>
          <Txt role="label">Ingredients</Txt>
          {ingredients.map((i, idx) => (
            <Line key={`${i.name}-${idx}`} name={i.name} value={ingredientMeta(i)} />
          ))}
        </View>
      ) : null}
      {warnings.length > 0 ? (
        <View style={styles.group}>
          <Txt role="label" ink="danger">
            Warnings
          </Txt>
          {warnings.map((w) => (
            <Txt key={w} role="bodySm">
              {w}
            </Txt>
          ))}
        </View>
      ) : null}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  group: { gap: grid.x2 },
  line: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  photo: { width: "100%", height: 160, borderRadius: radii.thumb, backgroundColor: tone.cardRaised },
});
