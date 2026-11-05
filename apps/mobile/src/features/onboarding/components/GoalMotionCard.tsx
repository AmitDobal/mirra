import { Image, StyleSheet, View } from "react-native";

import { GOAL_TILE_CLIP_IDS, MOTION_CLIPS, type MotionClipId } from "@/motion/clips.generated";
import { color, radius } from "@/theme/tokens";
import { MotionClip } from "@/ui/motion";

type GoalMotionCardProps = {
  readonly clipId: MotionClipId;
};

const ASPECT = 350 / 160;

/**
 * Stitch S03b 350×160 motion slot (arch §3): one player for the selected goal. Keyed by clip,
 * so a goal change mounts the new clip with its poster on top; the poster fades only on the
 * new clip's first frame. All five goal posters stay decoded underneath (the selected one
 * visible), so the swap never flashes an empty or black slot. Reduced motion → poster only.
 */
export const GoalMotionCard = ({ clipId }: GoalMotionCardProps) => {
  const clip = MOTION_CLIPS[clipId];
  return (
    <View style={styles.slot}>
      {GOAL_TILE_CLIP_IDS.map((id) => (
        <Image
          key={id}
          source={MOTION_CLIPS[id].poster}
          resizeMode="cover"
          style={[styles.fill, { opacity: id === clipId ? 1 : 0 }]}
        />
      ))}
      <MotionClip
        key={clipId}
        source={clip.source}
        poster={clip.poster}
        aspect={ASPECT}
        loop={clip.loop}
        bg="surfaceContainerLow"
        style={styles.clip}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  slot: {
    width: "100%",
    aspectRatio: ASPECT,
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  // Explicit size: an Image with only absoluteFill keeps its intrinsic pixel size on iOS.
  fill: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  // Transparent until the clip's own poster / first frame paints over the underlay.
  clip: { position: "absolute", top: 0, left: 0, height: "100%", backgroundColor: "transparent" },
});
