import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from "react-native";

import { radii, tone } from "@/theme/r5";
import { Cutout, personArt, type PersonSlot } from "@/ui/kit";
import { personSlotForLift } from "@/ui/kit/person-art";

import { usePersonSex } from "./use-person-sex";

type Props = {
  readonly name: PersonSlot;
  /** Square slot in pt. */
  readonly size: number;
  readonly decorative?: boolean;
  readonly style?: StyleProp<ImageStyle>;
};

/** An athlete cutout of the user's sex (AMI-233). Place it on a lime or lilac card. */
export const PersonCutout = ({ name, size, decorative, style }: Props) => (
  <Cutout name={name} sex={usePersonSex()} size={size} decorative={decorative} style={style} />
);

type ThumbProps = {
  /** Lift or workout name; picks the pose. */
  readonly lift: string;
  readonly index?: number;
  readonly size?: number;
};

/** How much bigger than the tile the figure is drawn, so the tile shows head to hips. */
const ZOOM = 1.7;

/**
 * Small lift picture for a list row: the athlete on a lime tile, cropped from the top.
 * Decorative: the row title already names the lift.
 */
export const PersonThumb = ({ lift, index = 0, size = 48 }: ThumbProps) => {
  const sex = usePersonSex();
  const art = personArt(personSlotForLift(lift, index), sex);
  const drawn = Math.round(size * ZOOM);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { width: size, height: size }]}
    >
      <Image
        source={art.source}
        resizeMode="contain"
        fadeDuration={0}
        style={{ width: drawn, height: drawn, marginTop: Math.round(size * 0.06) }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tile: { alignItems: "center", overflow: "hidden", borderRadius: radii.thumb, backgroundColor: tone.accent },
});
