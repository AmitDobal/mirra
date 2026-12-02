import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { color } from "@/theme/tokens";

type Stops = readonly (readonly [offset: number, opacity: number])[];

/** s53 hero: `rgba(surface,.95) 0% → .4 50% → transparent`, bottom up. */
const HERO: Stops = [
  [0, 0],
  [0.5, 0.4],
  [1, 0.95],
];
/** s52 top vignette `from-surface/80 via-surface/30 to-transparent` (144 pt). */
const TOP: Stops = [
  [0, 0.8],
  [0.5, 0.3],
  [1, 0],
];
/** s52 bottom vignette `from-surface/90 via-surface/40 to-transparent` (192 pt). */
const BOTTOM: Stops = [
  [0, 0],
  [0.5, 0.4],
  [1, 0.9],
];

const Band = ({ id, stops }: { readonly id: string; readonly stops: Stops }) => (
  <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([offset, opacity]) => (
          <Stop key={offset} offset={offset} stopColor={color.surface} stopOpacity={opacity} />
        ))}
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
  </Svg>
);

/** Surface-tinted scrims over the meal photo (tokens only; no rgba literals). */
export const PhotoScrim = ({ variant }: { readonly variant: "hero" | "scan" }) =>
  variant === "hero" ? (
    <Band id="snap-hero" stops={HERO} />
  ) : (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.top}>
        <Band id="snap-top" stops={TOP} />
      </View>
      <View style={styles.bottom}>
        <Band id="snap-bottom" stops={BOTTOM} />
      </View>
    </View>
  );

const styles = StyleSheet.create({
  top: { position: "absolute", top: 0, left: 0, right: 0, height: 144 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, height: 192 },
});
