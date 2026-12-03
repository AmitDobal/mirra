import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";

import { personArt, type ArtSex, type PersonSlot } from "./person-art";

export type ObjectCutout = "bowl";
export type CutoutName = PersonSlot | ObjectCutout;

const OBJECTS: Record<ObjectCutout, { readonly source: ImageSourcePropType; readonly label: string }> = {
  bowl: { source: require("../../../assets/cutouts/bowl.webp"), label: "Bowl of chicken, quinoa and vegetables" },
};

type Common = {
  /** Square slot in pt. */
  readonly size: number;
  /** Decorative next to a headline that already says it (default). False = read the label. */
  readonly decorative?: boolean;
  readonly style?: StyleProp<ImageStyle>;
};

/** A person needs a sex (screens use `PersonCutout`, which reads it); an object does not. */
type Props = Common &
  ({ readonly name: PersonSlot; readonly sex: ArtSex } | { readonly name: ObjectCutout; readonly sex?: undefined });

/**
 * Photoreal transparent cutouts (spec r5-revamp §5). Athletes wear black, so they sit on
 * a lime or lilac card only, never on a dark surface. 640 px WebP, drawn at most 320 pt.
 * Place it inside a `Card tone="lime" | "lilac"`; the card clips it.
 */
export const Cutout = ({ name, sex, size, decorative = true, style }: Props) => {
  const art = name === "bowl" ? OBJECTS[name] : personArt(name, sex);
  return (
    <Image
      source={art.source}
      resizeMode="contain"
      fadeDuration={0}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : "image"}
      accessibilityLabel={decorative ? undefined : art.label}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? "no" : "yes"}
      style={[{ width: size, height: size }, style]}
    />
  );
};
