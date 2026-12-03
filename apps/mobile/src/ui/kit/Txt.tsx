import type { ReactNode } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

import { text, tone, type TextRoleName } from "@/theme/r5";

type Ink = "strong" | "body" | "muted" | "accent" | "danger";

type Props = {
  readonly children: ReactNode;
  /** Type role from the r5 scale. Default `body`. */
  readonly role?: TextRoleName;
  /** strong = white, body = default, muted = secondary. Pass `color` for text on a colour card. */
  readonly ink?: Ink;
  readonly color?: string;
  readonly center?: boolean;
  readonly numberOfLines?: number;
  /** Shrink to fit on one line instead of wrapping or clipping (titles, numbers). */
  readonly fit?: boolean;
  readonly header?: boolean;
  readonly style?: StyleProp<TextStyle>;
};

const INK: Record<Ink, string> = {
  strong: tone.text,
  body: tone.textBody,
  muted: tone.textMuted,
  accent: tone.accent,
  danger: tone.danger,
};

const STRONG: ReadonlySet<TextRoleName> = new Set<TextRoleName>([
  "display",
  "title",
  "heading",
  "subhead",
  "metricXl",
  "metricLg",
  "metric",
]);

/** Default ink for a role: headings and numbers white, labels and captions muted, the rest body. */
export const defaultInk = (role: TextRoleName): Ink =>
  STRONG.has(role) ? "strong" : role === "label" || role === "caption" ? "muted" : "body";

/** Text in one r5 role. Dynamic Type is capped at 1.3x so layouts hold. */
export const Txt = ({ children, role = "body", ink, color, center, numberOfLines, fit, header, style }: Props) => (
  <Text
    accessibilityRole={header ? "header" : undefined}
    numberOfLines={numberOfLines ?? (fit ? 1 : undefined)}
    adjustsFontSizeToFit={fit}
    minimumFontScale={fit ? 0.7 : undefined}
    maxFontSizeMultiplier={1.3}
    style={[text[role], { color: color ?? INK[ink ?? defaultInk(role)] }, center ? { textAlign: "center" } : null, style]}
  >
    {children}
  </Text>
);
