import { memo } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";

import { grid, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";

type Props = {
  readonly source: ImageSourcePropType;
  readonly name: string;
  /** First chip (muscle) is lilac; the rest are neutral. */
  readonly chips: readonly string[];
};

/**
 * Exercise detail top block (r5, audit W-04): the lift name and its tags on canvas, then
 * the demo photo in a plain dark frame. No text on the photo, no scrim, no bleed.
 */
export const DetailHero = memo(({ source, name, chips }: Props) => (
  <View style={styles.root}>
    <Txt role="title" header numberOfLines={2} fit>
      {name}
    </Txt>
    {chips.length ? (
      <View style={styles.chips}>
        {chips.map((c, i) => (
          <Tag key={`${c}-${i}`} tone={i === 0 ? "lilac" : "neutral"} label={c} />
        ))}
      </View>
    ) : null}
    <View style={styles.frame}>
      <Image
        source={source}
        style={styles.img}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        accessibilityLabel={`${name} demo`}
      />
    </View>
  </View>
));
DetailHero.displayName = "DetailHero";

const styles = StyleSheet.create({
  root: { gap: grid.x3 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  frame: {
    aspectRatio: 16 / 10,
    overflow: "hidden",
    borderRadius: radii.thumb,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  img: { width: "100%", height: "100%" },
});
