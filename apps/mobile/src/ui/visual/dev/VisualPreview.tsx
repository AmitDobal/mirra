import { Apple, Flame, Utensils } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { s16LiveWorkoutHud, s19LogMeal } from "../../../../assets/stitch";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { useCheckPop, useDigitRoll, useFillOnMount, useSelectSpring } from "@/ui/motion/micro";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { ActionRow } from "../ActionRow";
import { CountUpText } from "../CountUpText";
import { HeroCard } from "../HeroCard";
import { IconTile } from "../IconTile";
import { InfoButton } from "../InfoButton";
import { RailCard } from "../RailCard";
import { RingStat } from "../RingStat";
import { StatTile } from "../StatTile";
import { StepPips } from "../StepPips";

const noop = () => undefined;

const Label = ({ children }: { children: string }) => (
  <Text style={sx("font-label-caps text-label-caps uppercase text-outline")}>{children}</Text>
);

const MotionDemo = () => {
  const [n, setN] = useState(250);
  const [on, setOn] = useState(false);
  const roll = useDigitRoll(n);
  const pop = useCheckPop(on);
  const spring = useSelectSpring(on);
  const fill = useFillOnMount(70);
  return (
    <View style={sx("gap-3")}>
      <View style={sx("h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest")}>
        <Animated.View style={[sx("h-1.5 rounded-full bg-primary-fixed"), fill.style]} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setN((v) => v + 250);
          setOn((v) => !v);
        }}
        style={sx("flex-row items-center gap-4 rounded-full bg-surface-container-high px-4 py-3")}
      >
        <Animated.Text style={[sx("font-headline text-headline-sm text-on-surface"), roll]}>{`+${n}`}</Animated.Text>
        <Animated.View style={pop}>
          <Flame size={20} color={color.primaryFixed} />
        </Animated.View>
        <Animated.View style={spring}>
          <Text style={sx("font-label-bold text-label-md text-primary-fixed")}>{on ? "Selected" : "Tap me"}</Text>
        </Animated.View>
      </Pressable>
    </View>
  );
};

/** Dev-only AMI-202 gallery of every shared visual part. Toggle OS Reduce Motion to compare. */
export const VisualPreview = () => {
  const reduced = useReducedMotion();
  return (
    <ScreenScroll dockPad={false}>
      <View style={sx("gap-5 px-5 pb-10 pt-4")}>
        <Text testID="visual-status" style={sx("font-body-sm text-body-sm text-on-surface-variant")}>
          {`reduce motion ${reduced ? "ON" : "off"}`}
        </Text>
        <Label>HeroCard</Label>
        <HeroCard
          chip="Left today"
          topRight={<InfoButton tone="dark" text="Calories you can still eat today." />}
          title="1,640"
          sub="kcal left"
          primary={{ label: "Snap meal", accessibilityLabel: "Snap meal", onPress: noop }}
          secondary={{ label: "Log", accessibilityLabel: "Log", onPress: noop }}
          right={<RingStat pct={41} />}
        />
        <Label>StatTile + CountUpText + RingStat</Label>
        <View style={sx("flex-row gap-3")}>
          <StatTile
            label="Protein"
            chip={{ label: "On track", tone: "lime" }}
            photo={s16LiveWorkoutHud.athleteDeepSquat}
            value={<CountUpText value={128} style={sx("font-headline text-headline-sm text-on-surface")} />}
            unit="g left"
            pct={62}
          />
          <StatTile label="Carbs" value="210" unit="g left" pct={140} barTone="lilac" />
        </View>
        <Label>RailCard</Label>
        <RailCard photo={s19LogMeal.mealFlankSteak} title="Goblet squat" sub="3 sets · 20kg" caption="Chest up" />
        <Label>ActionRow</Label>
        <ActionRow
          photo={s19LogMeal.mealFlankSteak}
          title="Fuel · 1,200 / 2,800 kcal"
          sub="1,600 kcal left"
          pill="+ Log fuel"
          accessibilityLabel="Log fuel"
          onPress={noop}
        />
        <Label>IconTile + StepPips + InfoButton</Label>
        <View style={sx("flex-row items-center gap-3")}>
          <IconTile icon={Utensils} tone="lime" />
          <IconTile icon={Apple} tone="lilac" />
          <IconTile icon={Flame} tone="crimson" />
          <IconTile icon={Flame} />
          <InfoButton text="Pips show glasses of water today." />
        </View>
        <StepPips total={11} done={4} />
        <Label>Micro-motion</Label>
        <MotionDemo />
      </View>
    </ScreenScroll>
  );
};
