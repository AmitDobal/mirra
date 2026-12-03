/**
 * Onboarding v2 per-variant copy (AMI-186; arch `onboarding-v2-motion.md` §2.3–§2.5).
 * Keys follow `copyKeyFor(step, ctx)` variants. Screens adopt these in AMI-189/190/191.
 */
import type { FocusAreaId, GoalId, PhysiqueId } from "@/features/onboarding/types";

type Direction = "down" | "up" | "hold";
type SexVariant = "female" | "male" | "neutral";

export const goalDisplayName: Record<GoalId, string> = {
  lose_fat: "Lose fat",
  build_muscle: "Build muscle",
  recomp: "Tone up",
  performance: "Get stronger",
  consistent: "Get consistent",
};

/** S06 title / sub per target direction. */
export const targetCopy: Record<Direction, { title: string; sub: string }> = {
  down: { title: "Your target", sub: "Pick a goal weight and how fast to lose." },
  up: { title: "Your target", sub: "Pick a goal weight and how fast to gain." },
  hold: {
    title: "Hold and rebuild",
    sub: "Toning up keeps your weight close. Adjust a little if you want.",
  },
};

/** S06b hold variant (recomp): no pace, a "Holding" tag and one band note. */
export const targetHoldCopy = {
  holding: "Holding",
  note: (band: string) => `Your weight stays within about ${band} while your training does the work.`,
} as const;

/** S06c strength baseline (Stitch `s06c_strength_baseline`). */
export const strengthBaselineCopy = {
  eyebrow: "Starting point",
  title: "Know your numbers?",
  sub: "Optional. A recent set for any lift sets your starting loads. Skip what you don’t know.",
  notSure: "Not sure yet",
  continue: "Continue →",
  weight: "Weight",
  reps: "Reps",
  clear: "Clear",
  addSet: "Add set",
  tierNote: "Your tier starts after your first logged sessions.",
  lifts: {
    bench_press: "Bench press",
    back_squat: "Back squat",
    deadlift: "Deadlift",
    overhead_press: "Overhead press",
  },
} as const;

/** Physique labels (same 5 ids for every sex; order comes from `flow/variants.ts`). */
export const physiqueLabels: Record<SexVariant, Record<PhysiqueId, string>> = {
  female: {
    toned: "Toned & defined",
    lean_cut: "Lean & cut",
    athletic: "Athletic",
    strong: "Strong & capable",
    muscular: "Muscular",
  },
  male: {
    lean_cut: "Lean & cut",
    muscular: "Muscular",
    athletic: "Athletic",
    strong: "Strong & capable",
    toned: "Toned & defined",
  },
  neutral: {
    lean_cut: "Lean & cut",
    athletic: "Athletic",
    muscular: "Muscular",
    toned: "Toned & defined",
    strong: "Strong & capable",
  },
};

export const focusAreaCopy = {
  title: "Focus areas",
  sub: "Optional. Pick up to 3.",
  max: "Pick up to 3",
  labels: {
    glutes: "Glutes",
    legs: "Legs",
    core: "Core",
    arms: "Arms",
    shoulders: "Shoulders",
    back: "Back",
    chest: "Chest",
  } satisfies Record<FocusAreaId, string>,
} as const;

/** Lifestyle cycle toggle (female only). Medical-free: nothing tracked. */
export const cycleToggleCopy = {
  label: "Flex my training around my cycle",
  hint: "Mirra asks how you feel. Nothing is tracked.",
} as const;

/** S09c lifestyle placeholder per goal (falls back to the Stitch default). */
export const lifestylePlaceholder: Partial<Record<GoalId, string>> = {
  performance: "e.g. Train before work. Bench stalls around 80 kg. Old knee tweak, squats are fine.",
  consistent: "e.g. Busy evenings, mornings work best. Gym is 10 minutes away. Hate long sessions.",
};

/** S10 mirror sub line per goal (falls back to `default`). */
export const mirrorLine: Partial<Record<GoalId, string>> & { default: string } = {
  default: "Optional. Used for shape progress — not a medical body-fat reading.",
  lose_fat: "Photos show change the scale misses.",
  recomp: "Toning up shows in photos first.",
};

export const mirrorLineFor = (goal: GoalId): string => mirrorLine[goal] ?? mirrorLine.default;

const STATUS_TAIL = ["Matching cuisine…", "Building week…"] as const;

/** S11 rotating status lines per goal. */
export const generatingStatusLines: Record<GoalId, readonly string[]> = {
  lose_fat: ["Setting your deficit…", "Protecting your muscle…", ...STATUS_TAIL],
  build_muscle: ["Planning your surplus…", "Stacking volume…", ...STATUS_TAIL],
  recomp: ["Holding your calories…", "Balancing lifts…", ...STATUS_TAIL],
  performance: ["Setting starting loads…", "Planning your top sets…", ...STATUS_TAIL],
  consistent: ["Fitting your days…", "Keeping sessions short…", ...STATUS_TAIL],
};

/** S12 week-reveal sub per goal. */
export const weekRevealSub: Record<GoalId, string> = {
  lose_fat: "Built to drop fat and keep muscle.",
  build_muscle: "Built to add muscle week by week.",
  recomp: "Built to change shape at the same weight.",
  performance: "Built to raise your lifts.",
  consistent: "Built around the days you picked.",
};

/** S43 commit line per goal; `n` = sessions per week. */
export const commitLine: Record<GoalId, (n: number) => string> = {
  lose_fat: (n) => `I commit to my ${n} sessions and logging my meals.`,
  build_muscle: (n) => `I commit to my ${n} sessions and hitting my protein.`,
  recomp: (n) => `I commit to my ${n} sessions this week.`,
  performance: (n) => `I commit to my ${n} sessions and logging every set.`,
  consistent: (n) => `I commit to showing up ${n} days this week.`,
};
