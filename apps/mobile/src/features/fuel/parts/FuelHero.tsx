import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useWindowDimensions } from "react-native";

import { FUEL } from "@/content/fuel";
import { useCountUp } from "@/ui/motion/micro";
import { HeroCard } from "@/ui/visual/HeroCard";
import { InfoButton } from "@/ui/visual/InfoButton";
import { RingStat } from "@/ui/visual/RingStat";

/** Count-up plays on the first mount of each calendar day only (module scope survives tab switches). */
let countedDay = "";
const useCountOncePerDay = (value: number): number => {
  const animate = useRef(countedDay !== new Date().toDateString()).current;
  useEffect(() => {
    countedDay = new Date().toDateString();
  }, []);
  const counted = useCountUp(value);
  return animate ? counted : value;
};

type Props = {
  readonly left: number;
  readonly over: boolean;
  readonly overBy: number;
  readonly target: number;
  readonly pct: number;
};

/** S50 lime hero: kcal left (or over), ring %, Snap meal + Log. */
export const FuelHero = ({ left, over, overBy, target, pct }: Props) => {
  const shown = useCountOncePerDay(over ? overBy : left);
  const { width } = useWindowDimensions();
  return (
    <HeroCard
      compact={width < 380}
      chip={over ? FUEL.over : FUEL.left}
      topRight={<InfoButton tone="dark" text={FUEL.info} />}
      title={`${over ? "+" : ""}${shown.toLocaleString()} kcal`}
      sub={`of ${target.toLocaleString()}`}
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
      right={<RingStat pct={pct} size={88} />}
    />
  );
};
