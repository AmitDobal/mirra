import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { grid } from "@/theme/r5";
import { Button, Chip, Screen, ScreenHeader, Txt, VOLT_POSES, Volt, toPose, type VoltPose } from "@/ui/kit";

const SIZES = [48, 72, 120, 160, 220] as const;

const toSize = (raw: string | undefined): number => {
  const n = Number(raw);
  return (SIZES as readonly number[]).includes(n) ? n : 160;
};

/**
 * Dev-only gallery for Volt the trainer (`<Volt pose />`, spec r5-revamp §6): every pose,
 * the sizes screens use, the pose swap and the hop.
 * Deep-link params drive it headlessly: `?pose=cheer&size=220&loop=2600`.
 */
export const VoltPreview = () => {
  const q = useLocalSearchParams<{ pose?: string; size?: string; loop?: string }>();
  const [pose, setPose] = useState<VoltPose>(toPose(q.pose));
  const [size, setSize] = useState(toSize(q.size));
  const [bump, setBump] = useState(0);
  const focused = useIsFocused();
  const loopMs = Number(q.loop ?? 0);

  // Recording aid: hop every `loop` ms while this preview is on screen.
  useEffect(() => {
    if (!loopMs || !focused) return undefined;
    const id = setInterval(() => setBump((n) => n + 1), loopMs);
    return () => clearInterval(id);
  }, [loopMs, focused]);

  return (
    <Screen header={<ScreenHeader title="Volt" onBack={() => router.back()} />} scroll>
      <View style={styles.body}>
        <Txt role="bodySm" ink="muted">{`${pose} · ${size} pt`}</Txt>
        <View style={styles.stage}>
          <Volt testID="volt-hero" pose={pose} size={size} bump={bump} paused={!focused} spoken />
        </View>
        <Button label="Hop" variant="secondary" size="md" onPress={() => setBump((n) => n + 1)} />

        <Txt role="label" ink="muted">
          Pose
        </Txt>
        <View style={styles.wrap}>
          {VOLT_POSES.map((p) => (
            <Chip key={p} label={p} selected={pose === p} onPress={() => setPose(p)} />
          ))}
        </View>

        <Txt role="label" ink="muted">
          Size
        </Txt>
        <View style={styles.wrap}>
          {SIZES.map((s) => (
            <Chip key={s} label={`${s}`} selected={size === s} onPress={() => setSize(s)} />
          ))}
        </View>

        <Txt role="label" ink="muted">
          All poses
        </Txt>
        <View style={styles.wrap}>
          {VOLT_POSES.map((p) => (
            <View key={p} style={styles.cell}>
              <Volt pose={p} size={72} paused />
              <Txt role="caption" ink="muted">
                {p}
              </Txt>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { gap: grid.x4, paddingBottom: grid.x10 },
  stage: { minHeight: 240, alignItems: "center", justifyContent: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  cell: { alignItems: "center", gap: grid.x1 },
});
