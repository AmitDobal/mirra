import { router } from "expo-router";
import { Image, Text, useWindowDimensions, View } from "react-native";

import { s15Today } from "../../../assets/stitch";
import { sx } from "@/theme/sx";
import { HeroCard, InfoButton } from "@/ui/visual";
import { focusLabel } from "./focus-label";
import { heroLayout } from "./hero-layout";

type Props = {
  readonly title: string;
  readonly focus: string | null;
  readonly minutes: number;
  readonly hasWorkout: boolean;
  readonly onStart: () => void;
  readonly onSwap: () => void;
};

/** S15c lime Today's Focus hero: title, one line, Start / Swap, portrait photo + minutes badge. */
export const TodayHeroCard = ({ title, focus, minutes, hasWorkout, onStart, onSwap }: Props) => {
  const { width } = useWindowDimensions();
  const layout = heroLayout(width);
  return (
    <HeroCard
      chip="Today's Focus"
      compact={layout.compact}
      topRight={
        <InfoButton
          tone="dark"
          accessibilityLabel="Why this workout?"
          text="Picked from your plan and how you recover."
          action={{ label: "Ask the coach", onPress: () => router.push("/(tabs)/plan-chat") }}
        />
      }
      title={title}
      sub={focusLabel(focus) ?? "Recovery focus"}
      primary={
        hasWorkout
          ? { label: "Start Workout", accessibilityLabel: "Start workout", onPress: onStart }
          : undefined
      }
      secondary={{ label: "Swap", accessibilityLabel: "Swap today's workout", onPress: onSwap }}
      right={
        <View
          style={[
            sx("overflow-hidden rounded-lg bg-on-primary-fixed"),
            { width: layout.photoW, height: layout.photoH },
          ]}
        >
          <Image
            source={s15Today.trainerSquat}
            accessibilityLabel="Today's focus"
            style={{ width: layout.photoW, height: layout.photoH }}
            resizeMode="cover"
          />
          {minutes > 0 ? (
            <View
              style={[
                sx("rounded-full bg-surface-dim/80 px-2 py-0.5"),
                { position: "absolute", right: 6, bottom: 6 },
              ]}
            >
              <Text style={sx("font-label-bold text-label-md text-on-surface")}>{minutes}m</Text>
            </View>
          ) : null}
        </View>
      }
    />
  );
};
