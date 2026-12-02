import { router } from "expo-router";
import { CalendarDays, Check, Moon, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { COMPLETE } from "@/content/workout-copy";
import { haptics } from "@/lib/haptics";
import { useTodayStore } from "@/features/today/today-store";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
import { LimeCta } from "@/ui/LimeCta";
import { useCheckPop } from "@/ui/motion";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { doneTitle, movesDone, nextSessionChip, recoveryHours, volumeText } from "./complete-model";
import { RoundButton } from "./HudParts";
import { RpeScale } from "./RpeScale";
import { TierUpList } from "./TierUpList";
import { useLoadUnit } from "./use-load-units";
import { useWorkoutStore } from "./workout-store";
import { sessionVolumeKg } from "./workout-volume";

/** s64 number tile: caps label over one big number. */
const Stat = ({ label, value }: { label: string; value: string }) => (
  <View
    style={sx("flex-1 rounded-md border border-surface-container-high bg-surface-container-low p-[14px]")}
    accessible
    accessibilityLabel={`${label} ${value}`}
  >
    <CapsLabel>{label}</CapsLabel>
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[sx("mt-1.5 font-headline text-headline-lg text-on-surface"), { fontVariant: ["tabular-nums"] }]}
    >
      {value}
    </Text>
  </View>
);

const Chip = ({ Icon, tint, label }: { Icon: typeof Moon; tint: string; label: string }) => (
  <View
    style={sx(
      "flex-row items-center gap-2 rounded-full border border-surface-container-high bg-surface-container-low px-4 py-[10px]",
    )}
  >
    <Icon size={16} color={tint} />
    <Text style={sx("font-label text-label-lg text-on-surface")}>{label}</Text>
  </View>
);

/** s64 Workout complete: check pop, `{Day} done`, three numbers, tier-up badges, RPE scale, chips. */
export const CompleteScreen = () => {
  const workoutTitle = useWorkoutStore((s) => s.workoutTitle);
  const rpe = useWorkoutStore((s) => s.rpe);
  const durationMin = useWorkoutStore((s) => s.durationMin);
  const setRpe = useWorkoutStore((s) => s.setRpe);
  const tierChanges = useWorkoutStore((s) => s.tierChanges);
  const logged = useWorkoutStore((s) => s.logged);
  const unit = useLoadUnit();
  const buzzed = useRef(false);
  const weekDays = useTodayStore((s) => s.weekDays);
  const dayIndex = useTodayStore((s) => s.dayIndex);
  // Check pop once on arrival (false → true after mount).
  const [arrived, setArrived] = useState(false);
  useEffect(() => setArrived(true), []);
  const pop = useCheckPop(arrived);

  const minutes = durationMin || Math.max(1, Math.round(useWorkoutStore.getState().elapsedSec() / 60));
  const next = nextSessionChip(weekDays, dayIndex);

  // One success haptic when a tier moved (the check pop already buzzed on arrival).
  useEffect(() => {
    if (buzzed.current || tierChanges.length === 0) return;
    buzzed.current = true;
    haptics.success();
  }, [tierChanges]);

  // Leave at once (modal slides down); the RPE save + reset finish in the background.
  const handleDone = () => {
    useWorkoutStore.getState().close();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/today");
  };

  return (
    <ScreenScroll dockPad={false}>
      <RoundButton label="Close" onPress={handleDone}>
        <X size={16} color={color.onSurface} strokeWidth={2.5} />
      </RoundButton>

      <View style={sx("mb-5 mt-2 items-center")}>
        <Animated.View style={[sx("h-16 w-16 items-center justify-center rounded-full bg-primary-fixed"), pop]}>
          <Check size={30} color={color.onPrimaryFixed} strokeWidth={3} />
        </Animated.View>
        <Text accessibilityRole="header" style={sx("mt-3 text-center font-headline text-headline-lg text-on-surface")}>
          {doneTitle(workoutTitle)}
        </Text>
      </View>

      <View style={sx("mb-[14px] flex-row gap-[10px]")}>
        <Stat label="MIN" value={String(minutes)} />
        <Stat label={unit.toUpperCase()} value={volumeText(sessionVolumeKg(logged), unit)} />
        <Stat label={COMPLETE.moves} value={String(movesDone(logged))} />
      </View>

      {tierChanges.length ? (
        <View style={sx("mb-[14px]")}>
          <TierUpList changes={tierChanges} />
        </View>
      ) : null}

      <View style={sx("mb-[14px]")}>
        <RpeScale rpe={rpe} onPick={setRpe} />
      </View>

      <View style={sx("mb-space-xl flex-row flex-wrap gap-2")}>
        <Chip Icon={Moon} tint={color.secondary} label={COMPLETE.recovery(recoveryHours(rpe))} />
        {next ? <Chip Icon={CalendarDays} tint={color.primaryFixed} label={next} /> : null}
      </View>

      <LimeCta label={COMPLETE.done} onPress={handleDone} />
    </ScreenScroll>
  );
};
