/**
 * Give-back renderers R0..R5 (stubs, AMI-194). Real numbers from the answers; minimal visuals.
 * AMI-195 owns rhythm / burn / target / look (own files), AMI-196 owns week / fuel.
 */
import { useShallow } from "zustand/react/shallow";

import { useOnboardingStore } from "../../store";
import { ReflectScreen } from "../ReflectScreen";
import { DayDots } from "./DayDots";
import { burnView, fuelView, lookView, rhythmView, targetView, weekView } from "./reflect-model";

export { BurnReflect } from "./burn";
export { LookReflect } from "./look";
export { RhythmReflect } from "./rhythm";
export { TargetReflect } from "./target";

// R4 / R5 live in their own files (AMI-196).
export { FuelReflect } from "./fuel";
export { WeekReflect } from "./week";
