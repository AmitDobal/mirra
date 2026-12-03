/**
 * Round 5 design system roles (spec: docs/02-design/r5-revamp.md).
 * Built on the Kinetic palette in `tokens.ts`: same hexes as the website (site-v2), fewer
 * roles, heavier type. New and migrated screens use these roles, never raw `color.*` steps.
 */
import { color, font, radius as baseRadius } from "./tokens";

/** Colour roles. One canvas, two card steps, three text roles, lime to act, lilac for data. */
export const tone = {
  canvas: color.background,
  card: color.surfaceContainerLow,
  cardRaised: color.surfaceContainerHigh,
  field: color.surfaceContainerHighest,
  /** Hairline on dark: on-surface at 8%. */
  hairline: `${color.onSurface}14`,
  /** Hairline on a lime or lilac card: ink at 12%. */
  hairlineInk: `${color.onPrimaryFixed}1f`,
  text: color.primary,
  textBody: color.onSurface,
  textMuted: color.onSurfaceVariant,
  accent: color.primaryFixed,
  onAccent: color.onPrimaryFixed,
  accent2: color.secondary,
  onAccent2: color.onSecondaryFixed,
  danger: color.error,
  /** Streak flame (badge only, spec §1 rule 3): one flat crimson, no gradient. */
  flame: color.streakFire,
  flameOff: color.outline,
  scrim: `${color.shadowInk}99`,
} as const;

/** 4 pt grid. Only these steps; no one-off values. */
export const grid = {
  x1: 4,
  x2: 8,
  x3: 12,
  x4: 16,
  x5: 20,
  x6: 24,
  x8: 32,
  x10: 40,
  x12: 48,
} as const;

/** Layout constants every screen shares. */
export const layout = {
  /** Screen side margin. */
  margin: grid.x5,
  /** Gap between cards in one group. */
  gutter: grid.x3,
  /** Gap between sections. */
  section: grid.x6,
  /** Minimum tap target (Apple HIG). */
  tapMin: 44,
  /** Primary CTA height. */
  cta: 56,
  /** Secondary / in-card button height. */
  control: 48,
  /** Floating tab dock clearance above the home indicator. */
  dockClearance: 96,
  /** Minimum bottom padding of the sticky CTA zone when the device has no home indicator. */
  footerMin: grid.x4,
} as const;

export const radii = {
  thumb: baseRadius.DEFAULT,
  tile: baseRadius.md,
  hero: baseRadius.lg,
  sheet: baseRadius.lg,
  pill: baseRadius.full,
} as const;

type TextRole = {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing?: number;
  readonly textTransform?: "uppercase";
};

const role = (fontFamily: string, fontSize: number, lineHeight: number, tracking = 0, caps = false): TextRole => ({
  fontFamily,
  fontSize,
  lineHeight,
  ...(tracking ? { letterSpacing: tracking * fontSize } : null),
  ...(caps ? { textTransform: "uppercase" as const } : null),
});

/**
 * Type roles, ready to spread into a style. Space Grotesk 700 for display, numbers, labels
 * and buttons; Plus Jakarta Sans for reading text. Nothing a user must read is below 14.
 */
export const text = {
  display: role(font.display, 40, 42, -0.03),
  title: role(font.headline, 30, 34, -0.02),
  heading: role(font.headline, 22, 26, -0.01),
  subhead: role(font.headlineSemi, 17, 22),
  body: role(font.bodyMedium, 16, 24),
  bodySm: role(font.bodyMedium, 14, 20),
  /** Units and legal lines only. */
  caption: role(font.bodyMedium, 12, 16),
  label: role(font.labelBold, 12, 16, 0.08, true),
  button: role(font.labelBold, 16, 20),
  buttonSm: role(font.labelBold, 14, 18),
  metricXl: role(font.display, 56, 56, -0.03),
  metricLg: role(font.display, 40, 42, -0.02),
  metric: role(font.display, 28, 30, -0.02),
} as const;

export type TextRoleName = keyof typeof text;

/** Dark UI: depth = surface step + hairline. Shadows only under floating layers. */
export const elevation = {
  flat: {},
  floating: {
    shadowColor: color.shadowInk,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 32,
    elevation: 12,
  },
} as const;

export const r5 = { tone, grid, layout, radii, text, elevation } as const;
