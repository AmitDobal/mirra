import { s19LogMeal } from "../../../assets/stitch";
import { ActionRow } from "@/ui/visual";

type Props = {
  readonly logged: number;
  readonly target: number;
  readonly left: number;
  readonly over: boolean;
  readonly overBy: number;
  readonly onLog: () => void;
};

/** S15B fuel row: meal photo anchor + kcal line + "+ Log fuel" → existing log-meal flow. */
export const FuelPhotoRow = ({ logged, target, left, over, overBy, onLog }: Props) => (
  <ActionRow
    photo={s19LogMeal.mealFlankSteak}
    title={`Fuel · ${logged} / ${target || "—"} kcal`}
    sub={over ? `Over by ${overBy} kcal` : `${left} kcal left`}
    subTone={over ? "error" : "muted"}
    pill="+ Log fuel"
    accessibilityLabel="Log fuel"
    onPress={onLog}
  />
);
