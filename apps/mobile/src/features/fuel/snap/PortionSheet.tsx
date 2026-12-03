import { useEffect, useState } from "react";

import { Button, Field, Sheet, Txt } from "@/ui/kit";

import type { SnapIngredient } from "./snap-model";

type Props = {
  readonly visible: boolean;
  readonly ingredients: readonly SnapIngredient[];
  /** Ingredient to focus when opened from a row; null = Edit All. */
  readonly focusId: string | null;
  readonly onClose: () => void;
  readonly onApply: (grams: Record<string, number>) => void;
};

/** Adjust grams per ingredient; macros rescale. `0` removes the row. No AI call. */
export const PortionSheet = ({ visible, ingredients, focusId, onClose, onApply }: Props) => {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!visible) return;
    setValues(Object.fromEntries(ingredients.map((i) => [i.id, i.grams === null ? "" : String(i.grams)])));
  }, [visible, ingredients]);

  const handleApply = () => {
    const next: Record<string, number> = {};
    for (const i of ingredients) {
      const raw = (values[i.id] ?? "").trim();
      if (raw === "") continue;
      const n = Math.round(Number(raw));
      if (Number.isFinite(n) && n >= 0 && n <= 5000 && n !== i.grams) next[i.id] = n;
    }
    onApply(next);
    onClose();
  };

  return (
    <Sheet visible={visible} title="Adjust portions" onClose={onClose} footer={<Button label="Apply" onPress={handleApply} />}>
      <Txt role="bodySm" ink="muted">
        Numbers change with the grams. Set 0 to remove an item.
      </Txt>
      {ingredients.map((i) => (
        <Field
          key={i.id}
          label={i.name}
          unit="g"
          accessibilityLabel={`${i.name} grams`}
          autoFocus={visible && focusId === i.id}
          keyboardType="number-pad"
          maxLength={4}
          value={values[i.id] ?? ""}
          onChangeText={(t) => setValues((p) => ({ ...p, [i.id]: t.replace(/[^0-9]/g, "") }))}
        />
      ))}
    </Sheet>
  );
};
