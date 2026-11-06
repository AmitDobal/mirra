import type { ImageSourcePropType } from "react-native";
import { Text, View } from "react-native";

import { sx } from "@/theme/sx";

import { PhotoThumb } from "./PhotoThumb";
import { PressCard } from "./PressCard";

type Props = {
  readonly photo: ImageSourcePropType;
  readonly title: string;
  /** Lime sub line under the title. */
  readonly sub: string;
  /** Muted one-liner under the row. */
  readonly caption?: string;
  readonly width?: number;
  readonly accessibilityLabel?: string;
  readonly onPress?: () => void;
  readonly onLongPress?: () => void;
};

/** Horizontal-rail card: round thumb, title, lime sub, muted caption. */
export const RailCard = ({
  photo,
  title,
  sub,
  caption,
  width = 200,
  accessibilityLabel,
  onPress,
  onLongPress,
}: Props) => (
  <PressCard
    accessibilityLabel={accessibilityLabel ?? title}
    onPress={onPress}
    onLongPress={onLongPress}
    outerStyle={{ width }}
    style={sx("gap-space-sm rounded-lg bg-surface-container-low p-space-sm")}
  >
    <View style={sx("flex-row items-center gap-space-sm")}>
      <PhotoThumb source={photo} size={40} />
      <View style={sx("min-w-0 flex-1")}>
        <Text style={sx("font-body-semi text-body-md text-on-surface")} numberOfLines={1}>
          {title}
        </Text>
        <Text style={sx("font-label-bold text-label-md text-primary-fixed")} numberOfLines={1}>
          {sub}
        </Text>
      </View>
    </View>
    {caption ? (
      <Text style={sx("font-body text-body-sm text-on-surface-variant")} numberOfLines={1}>
        {caption}
      </Text>
    ) : null}
  </PressCard>
);
