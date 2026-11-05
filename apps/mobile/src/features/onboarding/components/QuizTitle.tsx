import { StyleSheet, Text, View } from "react-native";

import { color, font, type } from "@/theme/tokens";

import { QuizEnter } from "./QuizEnter";

type QuizTitleProps = {
  /** Plain lime caps label (S06b/S06c/S06d/S09c); S03b has none. */
  readonly eyebrow?: string;
  readonly title: string;
  readonly sub: string;
};

/** v2 quiz title block: eyebrow → 8 pt → headline-md → 6 pt → body-sm (entrance slot 0). */
export const QuizTitle = ({ eyebrow, title, sub }: QuizTitleProps) => (
  <QuizEnter index={0}>
    {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
    <View style={eyebrow ? styles.titleGap : null}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>{sub}</Text>
    </View>
  </QuizEnter>
);

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    textTransform: "uppercase",
    color: color.primaryContainer,
  },
  titleGap: { marginTop: 8 },
  title: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    letterSpacing: type.headlineMd.size * type.headlineMd.tracking,
    color: color.onSurface,
  },
  sub: {
    marginTop: 6,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
});
