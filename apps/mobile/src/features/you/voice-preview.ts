import { setAudioModeAsync } from "expo-audio";
import * as Speech from "expo-speech";

import { getTrainerPersonaOption, type TrainerPersonaId } from "@/content/trainer-personas";
import { errorMessage, logger } from "@/lib/logger";

/**
 * Trainer voice preview on You (s70): speaks the persona's one-line sample with on-device TTS
 * ($0, works offline). The user tapped a face, so it plays even with the mute switch on.
 */
export const previewTrainerVoice = async (id: TrainerPersonaId): Promise<void> => {
  try {
    await setAudioModeAsync({ playsInSilentMode: true });
  } catch (err) {
    logger.warn("trainer.preview.audio_mode_failed", { message: errorMessage(err) });
  }
  void Speech.stop();
  Speech.speak(getTrainerPersonaOption(id).sampleLine, { language: "en-US", rate: 0.95, useApplicationAudioSession: true });
};

export const stopTrainerVoice = (): void => {
  void Speech.stop();
};
