import { Tag, type TagTone } from "@/ui/kit";

import type { StatusTone } from "./goal-view";

const TONES: Record<StatusTone, TagTone> = {
  lime: "lime",
  lavender: "lilac",
  // `behind` / `no_target`: calm neutral, never crimson (crimson = destructive only).
  neutral: "neutral",
};

type Props = {
  readonly label: string;
  readonly tone: StatusTone;
  /** On the lime hero every status is the ink tag (one colour pair per card). */
  readonly onHero?: boolean;
};

/** Goal status as the kit `Tag`: "On track" lime, "Learning your pace" lilac, others neutral. */
export const GoalStatusPill = ({ label, tone, onHero = false }: Props) => (
  <Tag label={label} tone={onHero ? "ink" : TONES[tone]} />
);
