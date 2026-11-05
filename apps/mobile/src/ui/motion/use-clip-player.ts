import { useEventListener } from "expo";
import { useVideoPlayer, type VideoSource } from "expo-video";
import { useEffect, useRef } from "react";

import { logger } from "@/lib/logger";

/**
 * Imports `expo-video` statically, so only `MotionVideo` (loaded lazily after the native
 * module check in `native-video.ts`) may import this file.
 */
type ClipPlayerOptions = {
  readonly source: VideoSource;
  readonly loop: boolean;
  /** Result of `shouldPlay` (wanted + focused + foreground). */
  readonly play: boolean;
  readonly onEnd?: () => void;
  readonly onError?: (message: string) => void;
};

export const useClipPlayer = ({ source, loop, play, onEnd, onError }: ClipPlayerOptions) => {
  const ended = useRef(false);
  const onEndRef = useRef(onEnd);
  const onErrorRef = useRef(onError);
  onEndRef.current = onEnd;
  onErrorRef.current = onError;

  const player = useVideoPlayer(source, (p) => {
    p.loop = loop;
    p.muted = true;
    // Decorative clips must never stop or duck the user's music / podcast.
    p.audioMixingMode = "mixWithOthers";
    p.staysActiveInBackground = false;
    p.showNowPlayingNotification = false;
  });

  useEffect(() => {
    player.loop = loop;
  }, [player, loop]);

  useEffect(() => {
    // A finished once-clip holds its last frame; refocus must not restart it.
    if (play && !(ended.current && !loop)) {
      player.play();
    } else {
      player.pause();
    }
    if (__DEV__) logger.info("motion", { action: play ? "play" : "pause" });
  }, [player, play, loop]);

  useEventListener(player, "playToEnd", () => {
    if (loop) return;
    ended.current = true;
    onEndRef.current?.();
  });

  useEventListener(player, "statusChange", ({ status, error }) => {
    if (status !== "error") return;
    logger.warn("motion", { error: error?.message ?? "player error" });
    onErrorRef.current?.(error?.message ?? "player error");
  });

  return player;
};
