import { Text, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { creditsPool, type CreditsSnapshot } from "@/lib/api/credits";
import { sx } from "@/theme/sx";
import { PressCard } from "@/ui/visual/PressCard";
import { RingStat } from "@/ui/visual/RingStat";

import { creditsView } from "./you-view";
import { line } from "./you-settings";

type Props = {
  readonly credits: CreditsSnapshot | null;
  /** Existing refresh alert, or the AI limit sheet when out of credits. */
  readonly onPress: () => void;
};

/** s70 credits tile: ring (credits left of the monthly pool, fills once on mount) + reset date. */
export const CreditsTile = ({ credits, onPress }: Props) => {
  const v = creditsView(credits, credits ? creditsPool(credits) : 0);
  const title = profileCopy.you.credits;
  return (
    <PressCard
      accessibilityLabel={`${title}: ${v.value} left. ${v.sub}`}
      onPress={onPress}
      style={[sx("flex-row items-center gap-[14px] rounded-md bg-surface-container-low p-4"), line.hair]}
    >
      <RingStat pct={v.pct} value={v.value} size={52} stroke={4} />
      <View style={sx("min-w-0 flex-1")}>
        <Text numberOfLines={1} style={sx("font-headline-semi text-headline-sm text-on-surface")}>
          {title}
        </Text>
        <Text numberOfLines={1} style={sx(`font-body text-body-sm ${v.exhausted ? "text-error" : "text-on-surface-variant"}`)}>
          {v.sub}
        </Text>
      </View>
    </PressCard>
  );
};
