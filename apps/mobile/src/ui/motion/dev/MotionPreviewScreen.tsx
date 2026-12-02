import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { FlowHeader } from "@/features/onboarding/components/FlowHeader";
import { haptics } from "@/lib/haptics";
import { sx } from "@/theme/sx";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { MotionClip } from "../MotionClip";
import { loadMotionVideo } from "../native-video";
import { useReducedMotion } from "../use-reduced-motion";

const CLIP = require("../../../../assets/motion-dev/placeholder.mp4") as number;
const POSTER = require("../../../../assets/motion-dev/placeholder.poster.png") as number;

/** Dev-only header input: split the demo total into YOU / TRAINING / PLAN (½ · ¼ · ¼). */
const demoSections = (index: number, total: number) => {
  const you = Math.ceil(total / 2);
  const training = Math.floor((total - you) / 2);
  const sizes = [you, training, total - you - training];
  let start = 0;
  return (["you", "training", "plan"] as const).map((id, i) => {
    const size = sizes[i] ?? 0;
    const done = Math.min(size, Math.max(0, index - start));
    start += size;
    return { id, size, done };
  });
};

const Chip = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={sx("rounded-full bg-surface-container-high px-3 py-2")}
  >
    <Text style={sx("font-label-md text-label-md text-on-surface")}>{label}</Text>
  </Pressable>
);

const Label = ({ children }: { children: string }) => (
  <Text style={sx("font-label-caps text-label-caps uppercase text-outline")}>{children}</Text>
);

/** Dev-only AMI-187 gallery: MotionClip loop / once / poster rule, FlowHeader, haptics. */
export const MotionPreviewScreen = () => {
  const { depth } = useLocalSearchParams<{ depth?: string }>();
  const level = Number(depth ?? "1");
  const reduced = useReducedMotion();
  const native = loadMotionVideo() !== null;
  const [loopMode, setLoopMode] = useState("…");
  const [onceMode, setOnceMode] = useState("…");
  const [onceRun, setOnceRun] = useState(0);
  const [ends, setEnds] = useState(0);
  const [step, setStep] = useState({ index: 3, total: 8 });

  return (
    <ScreenScroll dockPad={false}>
      <View style={sx("gap-6 px-5")}>
        <FlowHeader
          index={step.index}
          total={step.total}
          section="you"
          sections={demoSections(step.index, step.total)}
          onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        />
        <View style={sx("flex-row flex-wrap gap-2")}>
          <Chip label="3 / 8" onPress={() => setStep({ index: 3, total: 8 })} />
          <Chip label="4 / 12" onPress={() => setStep({ index: 4, total: 12 })} />
          <Chip
            label="Next"
            onPress={() => setStep((s) => ({ ...s, index: Math.min(s.total, s.index + 1) }))}
          />
        </View>

        <Text testID="motion-status" style={sx("font-body-sm text-body-sm text-on-surface-variant")}>
          {`depth ${level} · ExpoVideo ${native ? "yes" : "no"} · reduce motion ${reduced ? "ON" : "off"}`}
        </Text>

        <View style={sx("gap-2")}>
          <Label>{`Loop · ${loopMode}`}</Label>
          <View style={sx("overflow-hidden rounded-md")}>
            <MotionClip source={CLIP} poster={POSTER} aspect={1} bg="surface" onModeChange={setLoopMode} />
          </View>
        </View>

        <View style={sx("gap-2")}>
          <Label>{`Once · ${onceMode} · ended ×${ends}`}</Label>
          <View style={sx("flex-row items-center gap-3")}>
            <View style={[sx("overflow-hidden rounded-md"), { width: 140 }]}>
              <MotionClip
                key={onceRun}
                source={CLIP}
                poster={POSTER}
                aspect={1}
                loop={false}
                bg="surface"
                onModeChange={setOnceMode}
                onEnd={() => setEnds((n) => n + 1)}
              />
            </View>
            <Chip label="Replay" onPress={() => setOnceRun((n) => n + 1)} />
          </View>
        </View>

        <View style={sx("gap-2")}>
          <Label>Haptics</Label>
          <View style={sx("flex-row flex-wrap gap-2")}>
            <Chip label="select" onPress={haptics.select} />
            <Chip label="step" onPress={haptics.step} />
            <Chip label="success" onPress={haptics.success} />
          </View>
        </View>

        <Chip label="Volt preview (AMI-192)" onPress={() => router.push("/dev/volt")} />
        <Chip label="Visual parts (AMI-202)" onPress={() => router.push("/dev/visual")} />
        <Chip
          label="Push another (blur test)"
          onPress={() => router.push({ pathname: "/dev/motion", params: { depth: String(level + 1) } })}
        />
      </View>
    </ScreenScroll>
  );
};
