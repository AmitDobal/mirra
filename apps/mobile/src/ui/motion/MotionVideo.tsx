import { VideoView, type VideoContentFit, type VideoSource } from "expo-video";
import { StyleSheet } from "react-native";

import { useClipPlayer } from "./use-clip-player";

export type MotionVideoProps = {
  readonly source: VideoSource;
  readonly loop: boolean;
  readonly play: boolean;
  readonly contentFit: VideoContentFit;
  readonly onEnd?: () => void;
  readonly onError?: (message: string) => void;
  readonly onFirstFrame?: () => void;
};

/**
 * Native `expo-video` surface. Loaded lazily by `MotionClip` only after the ExpoVideo native
 * module is confirmed, because importing `expo-video` without it throws.
 * Android uses `textureView` so the clip respects the parent card's border radius.
 */
export const MotionVideo = ({
  source,
  loop,
  play,
  contentFit,
  onEnd,
  onError,
  onFirstFrame,
}: MotionVideoProps) => {
  const player = useClipPlayer({ source, loop, play, onEnd, onError });

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit={contentFit}
      nativeControls={false}
      allowsPictureInPicture={false}
      allowsVideoFrameAnalysis={false}
      surfaceType="textureView"
      useExoShutter={false}
      onFirstFrameRender={onFirstFrame}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
};
