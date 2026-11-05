/**
 * Give-back id → renderer (AMI-194). `app/(onboarding)/reflect/[id].tsx` looks the id up here.
 * Owners after wave 1: rhythm / burn / target / look AMI-195, week / fuel AMI-196.
 */
import type { ComponentType } from "react";

import { REFLECT_IDS, type ReflectId } from "../../flow/flow-table";
import { BurnReflect, FuelReflect, LookReflect, RhythmReflect, TargetReflect, WeekReflect } from "./renderers";

export const REFLECT_RENDERERS: Record<ReflectId, ComponentType> = {
  rhythm: RhythmReflect,
  burn: BurnReflect,
  target: TargetReflect,
  look: LookReflect,
  week: WeekReflect,
  fuel: FuelReflect,
};

export const isReflectId = (id: string | undefined): id is ReflectId =>
  id != null && (REFLECT_IDS as readonly string[]).includes(id);
