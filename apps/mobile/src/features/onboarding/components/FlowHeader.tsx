import { ChevronLeft } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useReducedMotion } from "@/ui/motion";

import { FLOW_FILL_MS, flowProgress, flowStepLabel } from "./flow-header-model";

type FlowHeaderProps = {
  /** 1-based step in the visible flow. */
  readonly index: number;
  /** Visible quiz steps for this user (changes when the flow adapts). */
  readonly total: number;
  readonly onBack: () => void;
  /** Optional Stitch "Skip" link; the slot stays reserved so the pill stays centred. */
  readonly onSkip?: () => void;
};

/**
 * Persistent quiz chrome, Stitch S05 (arch onboarding-v2-motion §5): 40 pt round back
 * button, centred `STEP n / N` pill, 6 pt track with a lime fill that animates 320 ms
 * (ease-out cubic) on index and total changes. Mounted above the Stack by AMI-189.
 */
export const FlowHeader = ({ index, total, onBack, onSkip }: FlowHeaderProps) => {
  const reducedMotion = useReducedMotion();
  const target = flowProgress(index, total);
  const label = flowStepLabel(index, total);
  const fill = useSharedValue(target);

  useEffect(() => {
    fill.value = reducedMotion
      ? target
      : withTiming(target, { duration: FLOW_FILL_MS, easing: Easing.out(Easing.cubic) });
  }, [fill, target, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={sx("gap-3")}>
      <View style={sx("h-14 flex-row items-center justify-between")}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [
            sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high"),
            pressed ? { transform: [{ scale: 0.95 }] } : null,
          ]}
        >
          <ChevronLeft color={color.onSurface} size={22} />
        </Pressable>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${label.step} of ${label.total}`}
          accessibilityValue={{ min: 0, max: label.total, now: label.step }}
          style={sx(
            "flex-row items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container px-3 py-1.5",
          )}
        >
          <Text style={sx("font-label-caps text-label-caps uppercase text-primary-fixed")}>Step</Text>
          <Text style={sx("font-headline-sm text-headline-sm text-on-surface")}>
            {`${label.step} `}
            <Text style={sx("font-body-sm text-body-sm text-on-surface-variant")}>{`/ ${label.total}`}</Text>
          </Text>
        </View>
        {onSkip ? (
          <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={sx("px-1 py-2")}>
            <Text style={sx("font-label-md text-label-md text-outline")}>Skip</Text>
          </Pressable>
        ) : (
          <View style={sx("h-10 w-10")} />
        )}
      </View>
      <View style={sx("h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest")}>
        <Animated.View style={[sx("h-full rounded-full bg-primary-fixed"), fillStyle]} />
      </View>
    </View>
  );
};
