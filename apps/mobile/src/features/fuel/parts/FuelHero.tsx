import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, useWindowDimensions } from "react-native";

import { FUEL } from "@/content/fuel";
import { useCountUp } from "@/ui/motion/micro";
import { HeroCard } from "@/ui/visual/HeroCard";
import { InfoButton } from "@/ui/visual/InfoButton";

import { HeroRing } from "./HeroRing";
import { heroTitle, shouldAnimateToday, type HeroView } from "./fuel-model";

/** Last day the hero animated. Module scope survives tab switches, so motion runs once per day. */
let animatedDay = "";

const useOncePerDay = (): boolean => {
  const animate = useRef(shouldAnimateToday(animatedDay)).current;
  useEffect(() => {
    animatedDay = new Date().toDateString();
  }, []);
  return animate;
};

const openDescribe = () => router.push("/(tabs)/meal-snap?mode=describe");

/** S50 lime hero: kcal left (or over), dark ring, Snap meal + Log. Long-press = Describe. */
export const FuelHero = ({ hero }: { readonly hero: HeroView }) => {
  const animate = useOncePerDay();
  const counted = useCountUp(hero.value);
  const shown = animate ? counted : hero.value;
  const { width } = useWindowDimensions();
  const compact = width < 380;
  return (
    // Not an a11y element: an accessible wrapper would swallow Snap / Log / (i) into one VoiceOver
    // stop. Describe stays reachable for VoiceOver via Log meal -> Describe meal.
    <Pressable accessible={false} onLongPress={openDescribe}>
      <HeroCard
        compact={compact}
        chip={hero.over ? FUEL.over : FUEL.left}
        topRight={<InfoButton tone="dark" text={FUEL.info} />}
        title={heroTitle(shown, hero.over)}
        sub={hero.sub}
        primary={{
          label: FUEL.snapMeal,
          accessibilityLabel: "Snap a meal photo",
          onPress: () => router.push("/(tabs)/meal-snap?mode=camera"),
        }}
        secondary={{
          label: FUEL.log,
          accessibilityLabel: "Log a meal",
          onPress: () => router.push("/(tabs)/log-meal"),
        }}
        right={<HeroRing pct={hero.ring} label={hero.ringLabel} animate={animate} size={compact ? 88 : 112} />}
      />
    </Pressable>
  );
};
