import { useIsFocused, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";

import {
  VOLT_STATES,
  Volt,
  VoltBubble,
  VoltHost,
  type VoltGoal,
  type VoltMachine,
  type VoltSize,
  type VoltSlot,
  type VoltState,
  volt,
} from "@/features/volt";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { ScreenScroll } from "@/ui/ScreenScroll";

const GOALS: readonly VoltGoal[] = ["lose_fat", "build_muscle", "recomp", "performance", "consistent"];
const SIZES: readonly VoltSize[] = ["sm", "md", "lg"];
const SLOTS: readonly VoltSlot[] = ["hidden", "quiz", "center"];

const Chip = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={sx("rounded-full px-3 py-2", on ? "bg-primary-fixed" : "bg-surface-container-high")}
  >
    <Text style={sx("font-label-md text-label-md", on ? "text-on-primary-fixed" : "text-on-surface")}>{label}</Text>
  </Pressable>
);

const Label = ({ children }: { children: string }) => (
  <Text style={sx("font-label-caps text-label-caps uppercase text-outline")}>{children}</Text>
);

const pick = <T extends string>(list: readonly T[], v: string | undefined, d: T): T =>
  list.includes(v as T) ? (v as T) : d;

/**
 * Dev-only AMI-192 gallery: every Volt state and goal reaction, sizes, reduced-motion
 * override, the cheer -> think race, static poses, and the persistent host + bubble.
 * Deep-link params drive it headlessly: ?state=cheer&goal=recomp&size=lg&reduced=1&loop=2600&slot=quiz
 */
export const VoltPreview = () => {
  const q = useLocalSearchParams<{ state?: string; goal?: string; size?: string; reduced?: string; loop?: string; slot?: string }>();
  const [state, setState] = useState<VoltState>(pick(VOLT_STATES, q.state, "idle"));
  const [goal, setGoal] = useState<VoltGoal | null>(q.goal ? pick(GOALS, q.goal, "lose_fat") : null);
  const [size, setSize] = useState<VoltSize>(pick(SIZES, q.size, "lg"));
  const [reduced, setReduced] = useState(q.reduced === "1");
  const [slot, setSlot] = useState<VoltSlot>(pick(SLOTS, q.slot, "hidden"));
  const [trigger, setTrigger] = useState(0);
  const [shown, setShown] = useState<VoltMachine | null>(null);
  const loopMs = Number(q.loop ?? 0);

  // Deep links stack previews; only the focused one drives the loop and the shared host.
  const focused = useIsFocused();
  const hosting = focused && slot !== "hidden";

  // Recording aid: replay the requested one-shot every `loop` ms.
  useEffect(() => {
    if (!loopMs || !focused) return undefined;
    const id = setInterval(() => setTrigger((n) => n + 1), loopMs);
    return () => clearInterval(id);
  }, [loopMs, focused]);

  useEffect(() => {
    if (!hosting) return undefined;
    volt.setSlot(slot);
    volt.react(state, goal);
    return () => volt.setSlot("hidden");
  }, [hosting, slot, state, goal, trigger]);

  const fire = (s: VoltState, g: VoltGoal | null = null) => {
    setState(s);
    setGoal(g);
    setTrigger((n) => n + 1);
  };
  const race = () => {
    fire("cheer");
    setTimeout(() => fire("think"), 50);
  };

  const status = shown ? `${shown.state}${shown.goal ? `:${shown.goal}` : ""} #${shown.token}` : "…";

  return (
    <View style={sx("flex-1 bg-surface")}>
      <ScreenScroll dockPad={false}>
        <View style={sx("gap-5 px-5 pb-10")}>
          <Text testID="volt-status" style={sx("font-body-sm text-body-sm text-on-surface-variant")}>
            {`Volt ${status} · ${size} · reduce motion ${reduced ? "ON" : "off"}`}
          </Text>
          {slot === "hidden" ? (
            <View style={[sx("items-center justify-center rounded-md"), { minHeight: 280 }]}>
              <Volt
                testID="volt-hero"
                state={state}
                goal={goal}
                size={size}
                trigger={trigger}
                reducedMotion={reduced}
                paused={!focused}
                onStateChange={setShown}
              />
            </View>
          ) : (
            <View style={{ minHeight: 280 }}>
              {slot === "quiz" ? <VoltBubble text="What's the goal?" /> : null}
            </View>
          )}

          <Label>States</Label>
          <View style={sx("flex-row flex-wrap gap-2")}>
            {VOLT_STATES.map((s) => (
              <Chip key={s} label={s} on={state === s && !goal} onPress={() => fire(s)} />
            ))}
            <Chip label="race cheer→think" onPress={race} />
          </View>

          <Label>Goal reactions (cheer)</Label>
          <View style={sx("flex-row flex-wrap gap-2")}>
            {GOALS.map((g) => (
              <Chip key={g} label={g} on={goal === g} onPress={() => fire("cheer", g)} />
            ))}
          </View>

          <Label>Size · host spot</Label>
          <View style={sx("flex-row flex-wrap gap-2")}>
            {SIZES.map((s) => (
              <Chip key={s} label={s} on={size === s} onPress={() => setSize(s)} />
            ))}
            {SLOTS.map((s) => (
              <Chip key={s} label={`host ${s}`} on={slot === s} onPress={() => setSlot(s)} />
            ))}
          </View>

          <View style={sx("flex-row items-center justify-between")}>
            <Label>Reduced motion override</Label>
            <Switch
              accessibilityLabel="Reduced motion"
              value={reduced}
              onValueChange={setReduced}
              trackColor={{ true: color.primaryFixed, false: color.surfaceContainerHighest }}
              thumbColor={color.onSurface}
            />
          </View>

          <Label>Static poses (reduced motion)</Label>
          <View style={sx("flex-row flex-wrap justify-between")}>
            {VOLT_STATES.map((s) => (
              <View key={s} style={sx("items-center")}>
                <Volt state={s} size="sm" reducedMotion />
                <Text style={sx("font-label-md text-label-md text-outline")}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScreenScroll>
      {hosting ? <VoltHost reducedMotion={reduced} /> : null}
    </View>
  );
};
