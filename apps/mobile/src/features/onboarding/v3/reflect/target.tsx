import { useVoltScene } from "@/features/volt";

import { useGoalPreview } from "../../use-goal-preview";
import { ReflectScreen } from "../ReflectScreen";
import { MiniCurve } from "./MiniCurve";
import { targetView } from "./reflect-model";

const TOP = 0.18;

/**
 * R2 (Stitch s06r): projected date from `previewGoal` + mini curve; hold shows `±band`;
 * a skipped target shows `Steady` with no curve.
 */
export const TargetReflect = () => {
  const { source, projection } = useGoalPreview();
  useVoltScene({ slot: "center", state: "cheer", centerTop: TOP });
  const skipped = projection.direction !== "hold" && (source.goalWeightKg == null || !projection.band.expected);
  return (
    <ReflectScreen id="target" view={targetView(source, projection)} top={TOP}>
      {skipped ? null : <MiniCurve direction={projection.direction} />}
    </ReflectScreen>
  );
};
