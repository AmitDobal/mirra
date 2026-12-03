import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";

export type CutoutName = "squat" | "curl" | "run" | "rest" | "bowl";

type Meta = {
  readonly source: ImageSourcePropType;
  /** Plain description for VoiceOver. */
  readonly label: string;
};

/**
 * Photoreal transparent cutouts (spec r5-revamp §5). Athletes wear black, so they sit on
 * a lime or lilac card only, never on a dark surface. 640 px WebP, drawn at most 320 pt.
 */
export const CUTOUTS: Record<CutoutName, Meta> = {
  squat: { source: require("../../../assets/cutouts/squat.webp"), label: "Athlete in a kettlebell squat" },
  curl: { source: require("../../../assets/cutouts/curl.webp"), label: "Athlete curling a dumbbell" },
  run: { source: require("../../../assets/cutouts/run.webp"), label: "Athlete running" },
  rest: { source: require("../../../assets/cutouts/rest.webp"), label: "Athlete resting on a box" },
  bowl: { source: require("../../../assets/cutouts/bowl.webp"), label: "Bowl of chicken, quinoa and vegetables" },
};

type Props = {
  readonly name: CutoutName;
  /** Square slot in pt. */
  readonly size: number;
  /** Decorative next to a headline that already says it (default). False = read the label. */
  readonly decorative?: boolean;
  readonly style?: StyleProp<ImageStyle>;
};

/** One cutout in a square slot. Place it inside a `Card tone="lime" | "lilac"`; the card clips it. */
export const Cutout = ({ name, size, decorative = true, style }: Props) => (
  <Image
    source={CUTOUTS[name].source}
    resizeMode="contain"
    fadeDuration={0}
    accessible={!decorative}
    accessibilityRole={decorative ? undefined : "image"}
    accessibilityLabel={decorative ? undefined : CUTOUTS[name].label}
    accessibilityElementsHidden={decorative}
    importantForAccessibility={decorative ? "no" : "yes"}
    style={[{ width: size, height: size }, style]}
  />
);
