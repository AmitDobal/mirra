/**
 * Onboarding v3 TRAINING section copy (arch `onboarding-v3-volt.md` §2). AMI-196 owns this
 * file after AMI-194. Lifestyle chips append phrases to `lifestyleNotes` (no contract change).
 */
import type { ScreenCopy } from "./budget";

const NEXT = "Next";

export const trainingCopy = {
  baseline: {
    bubble: "Know a recent lift?",
    buttons: [NEXT, "Not sure"],
    options: { bench_press: "Bench", back_squat: "Squat", deadlift: "Deadlift", overhead_press: "Press", reps: "reps" },
  },
  equipment: {
    bubble: "What can you train with?",
    buttons: [NEXT],
    options: {
      full_gym: "Full gym",
      dumbbells: "Dumbbells",
      barbell: "Barbell",
      machines: "Machines",
      cables: "Cables",
      bands: "Bands",
      bodyweight: "Bodyweight",
      home_minimal: "Home kit",
    },
  },
  days: {
    bubble: "Which days work?",
    buttons: [NEXT],
    options: { mon: "M", tue: "T", wed: "W", thu: "T", fri: "F", sat: "S", sun: "S" },
  },
  session: {
    bubble: "How long per workout?",
    options: { m20: "20", m30: "30", m45: "45", m60: "60", unit: "min" },
  },
  lifestyle: {
    bubble: "Anything about your days?",
    placeholder: "Or type it…",
    buttons: [NEXT, "Skip"],
    options: {
      desk: "Desk job",
      feet: "Active job",
      nights: "Night shifts",
      travel: "Travel often",
      early: "Early riser",
      owl: "Night owl",
      injury: "Old injury",
    },
  },
  cycle: {
    bubble: "Flex workouts to your cycle?",
    info: "Nothing's tracked.",
    options: { yes: "Yes", no: "No" },
  },
} as const satisfies Record<string, ScreenCopy>;

/** "4 days" pill under the day circles (number + unit, not counted). */
export const daysPicked = (n: number): string => `${n} day${n === 1 ? "" : "s"}`;

/** Phrase a lifestyle chip appends to `lifestyleNotes`. */
export const lifestylePhrase = (label: string): string => `${label}.`;
