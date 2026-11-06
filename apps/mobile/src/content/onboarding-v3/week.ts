/**
 * S12c week reveal data labels (AMI-191). Bubble and buttons live in `brand.ts`
 * (`brandCopy.weekReveal`); these are plan data (day tags, weekday, meta), not counted copy.
 */
export const weekCopy = {
  letters: ["M", "T", "W", "T", "F", "S", "S"],
  weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  tag: { lift: "Lift", rest: "Rest" },
  mins: (n: number) => `${n} min`,
  meta: (mins: number, exercises: number) =>
    exercises > 0 ? `${mins} min · ${exercises} exercises` : `${mins} min`,
} as const;
