import { useIsFocused } from "expo-router";
import { ArrowRight, Camera, Lock } from "lucide-react-native";
import type { ReactNode } from "react";
import { Image, Text, View, useWindowDimensions } from "react-native";

import { PROGRESS } from "@/content/progress";
import { PhotoScrim } from "@/features/fuel/snap/PhotoScrim";
import { Volt } from "@/features/volt";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { PressCard } from "@/ui/visual/PressCard";

import type { ComparePhoto } from "./compare-pair";
import { PhotoSplit } from "./PhotoSplit";
import { chipDate } from "./progress-model";

const FILL = { width: "100%", height: "100%" } as const;

type Props = {
  readonly baseline: ComparePhoto | null;
  readonly current: ComparePhoto | null;
  readonly onCompare: () => void;
  readonly onAdd: () => void;
};

const Pill = ({ label, a11y, onPress, icon }: { label: string; a11y: string; onPress: () => void; icon: "arrow" | "camera" }) => (
  <PressCard
    accessibilityLabel={a11y}
    onPress={onPress}
    style={sx("h-11 flex-row items-center gap-1.5 rounded-full bg-primary-fixed px-6")}
  >
    <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>{label}</Text>
    {icon === "arrow" ? (
      <ArrowRight size={16} color={color.onPrimaryFixed} />
    ) : (
      <Camera size={16} color={color.onPrimaryFixed} />
    )}
  </PressCard>
);

/** Bottom scrim, lime pill centred, lock bottom-right (s55). */
const Overlay = ({ pill }: { readonly pill: ReactNode }) => (
  <>
    <View pointerEvents="none" style={sx("absolute bottom-0 left-0 right-0 h-28")}>
      <PhotoScrim variant="hero" />
    </View>
    <View pointerEvents="box-none" style={sx("absolute bottom-4 left-0 right-0 items-center")}>
      {pill}
    </View>
    <View
      accessible
      accessibilityLabel={PROGRESS.private}
      style={sx("absolute bottom-4 right-4 h-8 w-8 items-center justify-center rounded-full bg-surface-container-high/90")}
    >
      <Lock size={15} color={color.onSurface} />
    </View>
  </>
);

/** s55 empty: Volt sm (idle, paused off-screen), `No photos yet.` + lime `Add photo`. */
const Empty = ({ onAdd }: { readonly onAdd: () => void }) => {
  const focused = useIsFocused();
  return (
    <PressCard
      accessibilityLabel={`${PROGRESS.emptyPhotos} ${PROGRESS.addPhoto}`}
      onPress={onAdd}
      style={sx("flex-row items-center gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low p-3")}
    >
      <Volt size="sm" state="idle" paused={!focused} />
      <Text style={sx("min-w-0 flex-1 font-body-medium text-body-md text-on-surface-variant")} numberOfLines={1}>
        {PROGRESS.emptyPhotos}
      </Text>
      <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
        <CapsLabel tone="dark">{PROGRESS.addPhoto}</CapsLabel>
      </View>
    </PressCard>
  );
};

/** One photo: full-bleed with its date chip; the pill asks for the second photo. */
const Single = ({ photo, height, onAdd }: { photo: ComparePhoto; height: number; onAdd: () => void }) => (
  <View style={[sx("overflow-hidden rounded-lg border border-surface-container-high bg-surface-container-low"), { height }]}>
    {photo.uri ? (
      <Image source={{ uri: photo.uri }} accessibilityLabel={photo.label} resizeMode="cover" style={FILL} />
    ) : (
      <View style={sx("h-full w-full items-center justify-center bg-surface-container-high")}>
        <Camera size={28} color={color.onSurfaceVariant} />
      </View>
    )}
    <View pointerEvents="none" style={sx("absolute right-4 top-4 rounded-full bg-primary-fixed px-[10px] py-1")}>
      <CapsLabel tone="dark">{chipDate(photo.takenAt, PROGRESS.start)}</CapsLabel>
    </View>
    <Overlay pill={<Pill label={PROGRESS.addPhoto} a11y={PROGRESS.addPhoto} onPress={onAdd} icon="camera" />} />
  </View>
);

/** s55 photo-pair hero: baseline left, latest right, lime split handle, date chips, `Compare`. */
export const ProgressHero = ({ baseline, current, onCompare, onAdd }: Props) => {
  const { height: screenH } = useWindowDimensions();
  const height = screenH < 700 ? 320 : 400;
  const only = current ?? baseline;
  if (!only) return <Empty onAdd={onAdd} />;
  if (!current || !baseline) return <Single photo={only} height={height} onAdd={onAdd} />;
  return (
    <PhotoSplit
      look="hero"
      height={height}
      left={{ uri: baseline.uri, chip: chipDate(baseline.takenAt, PROGRESS.start), label: baseline.label }}
      right={{ uri: current.uri, chip: chipDate(current.takenAt, PROGRESS.start), label: current.label }}
    >
      <Overlay pill={<Pill label={PROGRESS.compare} a11y={PROGRESS.compare} onPress={onCompare} icon="arrow" />} />
    </PhotoSplit>
  );
};
