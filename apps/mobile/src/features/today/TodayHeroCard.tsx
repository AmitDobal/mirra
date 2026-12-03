import { Play } from "lucide-react-native";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { PersonCutout } from "@/features/person/PersonCutout";
import { ENTRY } from "@/content/guide";
import { openAskVolt } from "@/features/coach/open-ask-volt";
import { grid } from "@/theme/r5";
import { Button, Card, Tag, Txt, buttonInk, cardInk } from "@/ui/kit";
import { InfoButton } from "@/ui/visual";

import { heroLayout } from "./hero-layout";
import { heroStats } from "./today-coach";
import { SHORT_SCREEN } from "./VoltBar";

type Props = {
  readonly title: string;
  readonly minutes: number;
  readonly totalSets: number;
  readonly hasWorkout: boolean;
  readonly workoutDone: boolean;
  readonly onStart: () => void;
  readonly onSwap: () => void;
};

const ink = cardInk("lime");

/**
 * Today hero (spec r5-revamp §8 Today): the one lime card. Tag, workout name, numbers,
 * athlete cutout, then one row of actions under everything, so the buttons never share
 * a row with the picture and nothing can overlap on a narrow phone.
 */
export const TodayHeroCard = ({ title, minutes, totalSets, hasWorkout, workoutDone, onStart, onSwap }: Props) => {
  const { width, height } = useWindowDimensions();
  // Short phone (iPhone SE): a smaller cutout, so the action tiles under the hero clear the dock.
  const cutout = height < SHORT_SCREEN ? 80 : heroLayout(width).compact ? 104 : 128;
  const stats = heroStats(minutes, totalSets);
  return (
    <Card tone="lime" size="hero">
      <View style={styles.top}>
        <Tag tone="ink" label={workoutDone ? "Done today" : hasWorkout ? "Today" : "Rest day"} />
        <InfoButton
          tone="dark"
          accessibilityLabel="Why this workout?"
          text="Picked from your plan and how you recover."
          action={{ label: ENTRY.askVolt, onPress: openAskVolt }}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.copy}>
          <Txt role="title" header color={ink.strong} numberOfLines={2} fit>
            {title}
          </Txt>
          {stats ? (
            <Txt role="subhead" color={ink.muted} numberOfLines={1}>
              {stats}
            </Txt>
          ) : null}
        </View>
        <PersonCutout name={hasWorkout ? "squat" : "rest"} size={cutout} style={styles.cutout} />
      </View>
      <View style={styles.actions}>
        {hasWorkout ? (
          <Button
            variant="ink"
            size="md"
            label="Start workout"
            accessibilityLabel="Start workout"
            icon={<Play size={14} color={buttonInk("ink")} fill={buttonInk("ink")} />}
            onPress={onStart}
            style={styles.grow}
          />
        ) : null}
        <Button
          variant="inkSoft"
          size="md"
          label="Swap"
          accessibilityLabel="Swap today's workout"
          onPress={onSwap}
          style={hasWorkout ? styles.swap : styles.grow}
        />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  body: { flexDirection: "row", alignItems: "flex-end", gap: grid.x3, marginTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1, alignSelf: "center" },
  // The cutout stands on the action row: no gap under its feet.
  cutout: { marginRight: -grid.x1 },
  actions: { flexDirection: "row", gap: grid.x2 },
  grow: { flex: 1, alignSelf: "auto" },
  swap: { alignSelf: "auto", minWidth: 96 },
});
