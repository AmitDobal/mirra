import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { CUISINE_OPTIONS } from "@/content/cuisines";
import { getMyFoodPrefs, patchFoodPrefs, type FoodPrefs } from "@/lib/api";
import { errorMessage, logger } from "@/lib/logger";
import { grid, tone } from "@/theme/r5";
import { Button, Chip, Sheet, Txt } from "@/ui/kit";

import { AVOID_OPTIONS, buildFoodPrefs, currentDiet, DIET_OPTIONS, selectedAvoid, type DietChoice } from "./diet-prefs";

type Props = {
  readonly visible: boolean;
  readonly onClose: () => void;
  /** Called after a successful save with the stored prefs. */
  readonly onSaved: (prefs: FoodPrefs) => void;
};

const Group = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <View style={styles.group}>
    <Txt role="label">{label}</Txt>
    <View style={styles.wrap}>{children}</View>
  </View>
);

/** Food preferences on the r5 `Sheet`: diet, cuisines, foods to avoid → PATCH /v1/me/preferences. */
export const DietPrefsSheet = ({ visible, onClose, onSaved }: Props) => {
  const [prev, setPrev] = useState<FoodPrefs | null>(null);
  const [diet, setDiet] = useState<DietChoice | null>(null);
  const [avoid, setAvoid] = useState<string[]>([]);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getMyFoodPrefs()
      .then((prefs) => {
        if (cancelled) return;
        setPrev(prefs);
        setDiet(currentDiet(prefs?.dietTags ?? []));
        setAvoid(selectedAvoid(prefs?.foodsAvoid ?? null));
        setCuisines([...(prefs?.cuisineStyles ?? [])]);
      })
      .catch((err: unknown) => {
        logger.warn("diet_prefs.load_failed", { message: errorMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const handleToggleAvoid = (word: string) =>
    setAvoid((list) => (list.includes(word) ? list.filter((w) => w !== word) : [...list, word]));
  const handleToggleCuisine = (id: string) =>
    setCuisines((list) => (list.includes(id) ? list.filter((c) => c !== id) : [...list, id]));

  const canSave = Boolean(diet) && cuisines.length > 0 && !loading;

  const handleSave = async () => {
    if (!diet || cuisines.length === 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await patchFoodPrefs(buildFoodPrefs(prev, diet, avoid, cuisines));
      onSaved(res.preferences);
    } catch (err) {
      logger.warn("diet_prefs.save_failed", { message: errorMessage(err) });
      setError("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      title="Food preferences"
      onClose={onClose}
      footer={
        <>
          {error ? (
            <Txt role="bodySm" ink="danger" center>
              {error}
            </Txt>
          ) : null}
          <Button label="Save" loading={saving} disabled={!canSave} onPress={() => void handleSave()} />
        </>
      }
    >
      <Txt role="bodySm" ink="muted">
        Meal plans only use foods that fit.
      </Txt>
      {loading ? (
        <ActivityIndicator accessibilityLabel="Loading your food preferences" color={tone.accent} style={styles.spinner} />
      ) : (
        <>
          <Group label="How you eat">
            {DIET_OPTIONS.map((o) => (
              <Chip key={o.id} label={o.label} selected={diet === o.id} onPress={() => setDiet(o.id)} />
            ))}
          </Group>
          <Group label="Cuisines · pick 1 or more">
            {CUISINE_OPTIONS.map((o) => (
              <Chip key={o.id} label={o.label} selected={cuisines.includes(o.id)} onPress={() => handleToggleCuisine(o.id)} />
            ))}
          </Group>
          <Group label="Avoid">
            {AVOID_OPTIONS.map((word) => (
              <Chip
                key={word}
                label={word.charAt(0).toUpperCase() + word.slice(1)}
                selected={avoid.includes(word)}
                onPress={() => handleToggleAvoid(word)}
              />
            ))}
          </Group>
        </>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  group: { gap: grid.x2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  spinner: { marginVertical: grid.x6 },
});
