/**
 * How big Volt stands on a quiz step (AMI-233, docs/02-design/r6-sex-imagery.md §4). Steps
 * with few answers left the screen half empty, so Volt moves to the top as "your trainer"
 * and grows into the spare room. He never costs an answer its place: a size is used only
 * when Volt, the question and every answer still end above the sticky button without
 * scrolling. Pure (no React Native import), so `node --test` covers every step × phone.
 */

/** Volt beside the question: the size every step had before, and the fallback. */
export const VOLT_INLINE = 56;
/** Sizes for Volt above the question, largest first. */
export const VOLT_TOP_SIZES: readonly number[] = [128, 104, 88];

/**
 * Height in pt of the answers under the question, read off the 16 Pro and SE screenshots
 * (rows 64 + 12 gap, tiles and rulers as built). A step that is not listed is already
 * full (grids, pickers, the mirror card) and keeps the inline Volt.
 */
export const QUIZ_BODY_PT: Readonly<Record<string, number>> = {
  goal: 368,
  experience: 292,
  sex: 216,
  age: 300,
  height: 330,
  weight: 330,
  target: 330,
  pace: 200,
  schedule: 150,
  session: 300,
  cycle: 144,
};

/** Fixed parts of the quiz shell, in pt (kit `Screen`, `FlowHeader`, `Button`). */
const HEADER = 56;
const ASK_TOP = 8;
const BODY_END = 24;
const FOOTER_TOP = 12;
const FOOTER_MIN = 16;
const CTA = 56;
const SECONDARY = 44 + 8;
/** Question: two lines of the `heading` role. */
const QUESTION = 64;
const VOLT_GAP = 12;
const SECTION = 24;
/** Air kept above the button so the last answer never touches it. */
const SLACK = 16;

export type QuizVoltInput = {
  readonly step: string;
  /** Window height in pt. */
  readonly height: number;
  readonly insets: { readonly top: number; readonly bottom: number };
  readonly hasCta: boolean;
  readonly hasSecondary: boolean;
};

const safe = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/** Room between the header and the sticky zone. */
export const quizBodyRoom = ({ height, insets, hasCta, hasSecondary }: Omit<QuizVoltInput, "step">): number => {
  const bottom = Math.max(safe(insets.bottom), FOOTER_MIN);
  const footer = hasCta || hasSecondary ? FOOTER_TOP + bottom + (hasCta ? CTA : 0) + (hasSecondary ? SECONDARY : 0) : bottom;
  return safe(height) - safe(insets.top) - HEADER - ASK_TOP - BODY_END - footer;
};

/** What the top layout needs for a Volt of `size` on this step. */
export const quizTopNeed = (step: string, size: number): number | null => {
  const body = QUIZ_BODY_PT[step];
  return body === undefined ? null : size + VOLT_GAP + QUESTION + SECTION + body + SLACK;
};

/** Volt's size on this step and phone: a top size when it fits, else the inline size. */
export const quizVoltSize = (input: QuizVoltInput): number => {
  const room = quizBodyRoom(input);
  for (const size of VOLT_TOP_SIZES) {
    const need = quizTopNeed(input.step, size);
    if (need !== null && need <= room) return size;
  }
  return VOLT_INLINE;
};

export const isTopVolt = (size: number): boolean => size > VOLT_INLINE;
