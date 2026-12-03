import { ChefHat } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { CUISINE_OPTIONS } from "@/content/cuisines";
import { ENTRY } from "@/content/guide";
import { openProUpsell } from "@/features/you/AiLimitSheet";
import { getMyFoodPrefs, type FoodPrefs, type PlannedMeal } from "@/lib/api";
import { isProNow, useIsPro } from "@/stores/pro-access";
import { grid, tone } from "@/theme/r5";
import { Button, Sheet, Tag, Txt, buttonInk } from "@/ui/kit";

import { ChefComposer, ChefThread } from "./ChefChat";
import { useChefStore } from "./chef-store";
import { DIET_OPTIONS } from "./diet-prefs";
import { MacroCells } from "./parts/MacroCells";
import { formatPortion } from "./portion";

type Props = {
  readonly meal: PlannedMeal | null;
  /** Open straight into Chef chat (long-press menu → Chef). */
  readonly startInChat?: boolean;
  readonly onClose: () => void;
};

const labelOf = (options: readonly { id: string; label: string }[], id: string): string =>
  options.find((o) => o.id === id)?.label ?? id;

const tagsFrom = (prefs: FoodPrefs | null): string[] =>
  prefs
    ? [
        ...prefs.dietTags.filter((t) => t !== "high_protein").map((t) => labelOf(DIET_OPTIONS, t)),
        ...prefs.cuisineStyles.map((c) => labelOf(CUISINE_OPTIONS, c)),
      ]
    : [];

/**
 * Planned-meal detail on the r5 `Sheet`: numbers, ingredients, recipe, and a Chef chat view
 * in the same sheet. Opening it loads the stored / template recipe only (no AI). The AI
 * recipe and every Chef message start from a tap and are Pro only (server gate → Pro sheet).
 */
export const MealDetailSheet = ({ meal, startInChat = false, onClose }: Props) => {
  const [shown, setShown] = useState<PlannedMeal | null>(meal);
  const [view, setView] = useState<"detail" | "chat">("detail");
  const [tags, setTags] = useState<string[]>([]);
  const open = useChefStore((s) => s.open);
  const close = useChefStore((s) => s.close);
  const generate = useChefStore((s) => s.generate);
  const detail = useChefStore((s) => s.detail);
  const loading = useChefStore((s) => s.loading);
  const generating = useChefStore((s) => s.generating);
  const error = useChefStore((s) => s.error);
  const outOfCredits = useChefStore((s) => s.outOfCredits);
  // A free account never sees a credit price: the button names Pro and opens the Pro sheet.
  const pro = useIsPro();

  const mealId = meal?.id;
  useEffect(() => {
    if (meal) setShown(meal);
  }, [meal]);

  useEffect(() => {
    if (!mealId) return;
    setView(startInChat ? "chat" : "detail");
    void open(mealId);
    getMyFoodPrefs()
      .then((prefs) => setTags(tagsFrom(prefs)))
      .catch(() => setTags([]));
    return () => close();
  }, [mealId, startInChat, open, close]);

  if (!shown) return null;
  const recipe = detail?.recipe;
  const isAi = recipe?.source === "openai";
  const credits = detail?.costs.recipe ?? 2;
  const handleRecipe = () => {
    if (isProNow()) void generate();
    else openProUpsell();
  };
  const chat = view === "chat";

  return (
    <Sheet
      visible={meal !== null}
      title={shown.title}
      onClose={onClose}
      followEnd={chat}
      footer={
        chat ? (
          <>
            <ChefComposer />
            <Button label="Back to meal" variant="ghost" size="md" accessibilityLabel="Back to meal details" onPress={() => setView("detail")} />
          </>
        ) : (
          <Button
            label="Ask Chef"
            accessibilityLabel={`Ask Chef about ${shown.title}`}
            icon={<ChefHat size={18} color={buttonInk("primary")} />}
            iconLeading
            onPress={() => setView("chat")}
          />
        )
      }
    >
      {chat ? (
        <ChefThread />
      ) : (
        <>
          <View style={styles.wrap}>
            <Tag tone="lilac" label={shown.slot} />
            {tags.slice(0, 3).map((t) => (
              <Tag key={t} label={t} />
            ))}
          </View>
          <MacroCells
            cells={[
              { label: "kcal", value: `${shown.fit === "approx" ? "~" : ""}${shown.kcal.toLocaleString("en-US")}` },
              { label: "protein", value: `${Math.round(shown.proteinG)} g` },
              { label: "carbs", value: `${Math.round(shown.carbsG)} g` },
              { label: "fat", value: `${Math.round(shown.fatG)} g` },
            ]}
          />
          <View style={styles.group}>
            <Txt role="label">Ingredients</Txt>
            {shown.items.map((item) => (
              <View key={item.foodId} style={styles.line}>
                <Txt role="body" numberOfLines={1} style={styles.flex}>
                  {item.name}
                </Txt>
                <Txt role="bodySm" ink="muted" numberOfLines={1}>
                  {`${formatPortion(item)} · ${Math.round(item.grams)} g`}
                </Txt>
              </View>
            ))}
          </View>
          <View style={styles.group}>
            <View style={styles.line}>
              <Txt role="label" style={styles.flex}>
                Recipe
              </Txt>
              {recipe ? (
                <Txt role="caption">{`${recipe.prepMinutes + recipe.cookMinutes} min · ${isAi ? "AI recipe" : "Basic recipe"}`}</Txt>
              ) : null}
            </View>
            {loading ? <ActivityIndicator accessibilityLabel="Loading recipe" color={tone.accent} style={styles.spinner} /> : null}
            {error ? (
              <View style={styles.group}>
                <Txt role="bodySm" ink="danger">
                  {error}
                </Txt>
                <Button label="Try again" accessibilityLabel="Retry" variant="secondary" size="md" onPress={() => void open(shown.id)} />
              </View>
            ) : null}
            {recipe?.steps.map((step, i) => (
              <Txt key={step} role="body">
                {`${i + 1}. ${step}`}
              </Txt>
            ))}
            {outOfCredits ? (
              <Txt role="bodySm" ink="danger">
                Out of AI credits
              </Txt>
            ) : null}
            {recipe && !isAi ? (
              <Button
                variant="secondary"
                size="md"
                label={pro ? `Write AI recipe · ${credits} credits` : `Write AI recipe · ${ENTRY.pro}`}
                accessibilityLabel={pro ? `Write an AI recipe, ${credits} credits` : `Write an AI recipe, ${ENTRY.pro}`}
                loading={generating}
                onPress={handleRecipe}
              />
            ) : null}
          </View>
        </>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  group: { gap: grid.x2 },
  line: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  spinner: { marginVertical: grid.x4 },
});
