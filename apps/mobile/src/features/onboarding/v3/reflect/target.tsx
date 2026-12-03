import { useGoalPreview } from "../../use-goal-preview";
import { ReflectScreen } from "../ReflectScreen";
import { MiniCurve } from "./MiniCurve";
import { targetView } from "./reflect-model";

/**
 * R2: projected date from `previewGoal` + mini curve; hold shows the ± band; a skipped
 * target shows `Steady` with no curve.
 */
export const TargetReflect = () => {
  const { source, projection } = useGoalPreview();
  const skipped = projection.direction !== "hold" && (source.goalWeightKg == null || !projection.band.expected);
  return (
    <ReflectScreen id="target" view={targetView(source, projection)}>
      {skipped ? null : <MiniCurve direction={projection.direction} />}
    </ReflectScreen>
  );
};
