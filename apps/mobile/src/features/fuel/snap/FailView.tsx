import { CameraOff, CloudOff, ScanSearch, Timer, TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { LimeCta } from "@/ui/LimeCta";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { failActions, type SnapFailure } from "./snap-errors";

const ICONS = {
  permission: CameraOff,
  credits: TriangleAlert,
  pro: TriangleAlert,
  network: CloudOff,
  unreadable: ScanSearch,
  timeout: Timer,
  generic: TriangleAlert,
} as const;

type Props = {
  readonly failure: SnapFailure;
  readonly onRetry: () => void;
  readonly onDescribe: () => void;
  readonly onManual: () => void;
  readonly onClose: () => void;
};

/** Scan failed: icon, ≤5-word title, ≤8-word body, then retry / describe / manual / close (r3 buttons). */
export const FailView = ({ failure, onRetry, onDescribe, onManual, onClose }: Props) => {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const Icon = ICONS[failure.kind];
  const can = failActions(failure.kind);

  return (
    <Animated.View
      entering={reduced ? undefined : FadeIn.duration(200)}
      style={[styles.root, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20 }]}
    >
      <View style={styles.body}>
        <View style={sx("mb-2 h-[72px] w-[72px] items-center justify-center rounded-full bg-error-container/40")}>
          <Icon size={30} color={color.error} />
        </View>
        <Text accessibilityRole="header" style={sx("text-center font-headline-md text-headline-md text-on-surface")}>
          {failure.title}
        </Text>
        <Text style={sx("text-center font-body-md text-body-md text-on-surface-variant")}>{failure.body}</Text>
      </View>
      <View style={styles.actions}>
        {can.retry ? <LimeCta label="Try again" onPress={onRetry} /> : null}
        {can.describe ? <LimeCta label="Describe instead" variant="dark" onPress={onDescribe} /> : null}
        <LimeCta label="Log manually" variant="ghost" onPress={onManual} />
        <LimeCta label="Close" variant="ghost" onPress={onClose} style={styles.close} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface, paddingHorizontal: 20, justifyContent: "space-between" },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  actions: { gap: 8 },
  close: { height: 44 },
});
