import type { ImageSourcePropType } from "react-native";
import { Text, View } from "react-native";

import { sx } from "@/theme/sx";

import { PhotoThumb } from "./PhotoThumb";
import { PressCard } from "./PressCard";

type Props = {
  readonly photo: ImageSourcePropType;
  /** Number line, e.g. `Fuel · 1,200 / 2,800 kcal`. */
  readonly title: string;
  readonly sub: string;
  /** `error` turns the sub crimson-light (over target). */
  readonly subTone?: "muted" | "error";
  /** Lime pill label. */
  readonly pill: string;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
};

/** Action row: tile thumb, number line + sub, lime pill. */
export const ActionRow = ({ photo, title, sub, subTone = "muted", pill, accessibilityLabel, onPress }: Props) => (
  <PressCard
    accessibilityLabel={accessibilityLabel}
    onPress={onPress}
    style={sx("flex-row items-center gap-space-sm rounded-lg bg-surface-container-low p-space-sm")}
  >
    <PhotoThumb source={photo} size={48} shape="tile" accessibilityLabel="Meal photo" />
    <View style={sx("min-w-0 flex-1")}>
      <Text style={sx("font-headline-semi text-body-lg text-on-surface")} numberOfLines={1}>
        {title}
      </Text>
      <Text
        style={sx(`font-body text-body-sm ${subTone === "error" ? "text-error" : "text-on-surface-variant"}`)}
        numberOfLines={1}
      >
        {sub}
      </Text>
    </View>
    <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
      <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>{pill}</Text>
    </View>
  </PressCard>
);
