import { useEffect, useState } from "react";

import { useLoadUnit } from "@/features/workout/use-load-units";
import { Button, Field, Sheet, Txt } from "@/ui/kit";

import { validWeightKg, weightInputText, weightRangeText } from "./body-weight-input";

type Props = {
  readonly visible: boolean;
  readonly saving: boolean;
  readonly initialKg: number | null;
  readonly onClose: () => void;
  readonly onSubmit: (kg: number) => void;
};

/** One weight field in the user's unit (kg or lb) on the r5 `Sheet`; always submits kg. */
export const LogWeightSheet = ({ visible, saving, initialKg, onClose, onSubmit }: Props) => {
  const unit = useLoadUnit();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setValue(weightInputText(initialKg, unit));
    setError(null);
  }, [visible, initialKg, unit]);

  const handleSave = () => {
    const kg = validWeightKg(value, unit);
    if (kg === null) {
      setError(`Enter a weight between ${weightRangeText(unit)}`);
      return;
    }
    setError(null);
    onSubmit(kg);
  };

  return (
    <Sheet
      visible={visible}
      title="Log weight"
      onClose={onClose}
      footer={<Button label="Save" accessibilityLabel="Save weight" loading={saving} onPress={handleSave} />}
    >
      <Txt role="bodySm" ink="muted">
        Your plan uses your latest weight.
      </Txt>
      <Field
        label="Weight"
        unit={unit}
        accessibilityLabel={unit === "kg" ? "Weight in kilograms" : "Weight in pounds"}
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        autoFocus
        placeholder="0.0"
        maxLength={6}
        onSubmitEditing={handleSave}
      />
      {error ? (
        <Txt role="bodySm" ink="danger">
          {error}
        </Txt>
      ) : null}
    </Sheet>
  );
};
