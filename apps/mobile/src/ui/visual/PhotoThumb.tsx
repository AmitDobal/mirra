import { Image, type ImageSourcePropType, StyleSheet } from "react-native";

import { color } from "@/theme/tokens";

type Props = {
  readonly source: ImageSourcePropType;
  readonly size?: number;
  /** round = circle, tile = 16 pt corners with hairline border (Fuel row). */
  readonly shape?: "round" | "tile";
  readonly accessibilityLabel?: string;
};

/** Round / tile photo thumb used in stat tiles, rail cards and action rows. */
export const PhotoThumb = ({ source, size = 48, shape = "round", accessibilityLabel }: Props) => (
  <Image
    source={source}
    accessibilityLabel={accessibilityLabel}
    resizeMode="cover"
    style={[
      { width: size, height: size, borderRadius: shape === "round" ? size / 2 : 16 },
      shape === "tile" && styles.border,
    ]}
  />
);

const styles = StyleSheet.create({
  border: { borderWidth: 1, borderColor: color.surfaceContainerHigh },
});
