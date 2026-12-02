import { useCallback } from "react";
import { Alert } from "react-native";

import { PROGRESS } from "@/content/progress";
import { haptics } from "@/lib/haptics";

import { useProgressStore } from "./progress-store";

type Picker = {
  requestMediaLibraryPermissionsAsync: () => Promise<{ granted: boolean }>;
  launchImageLibraryAsync: (opts: {
    mediaTypes: string;
    quality: number;
  }) => Promise<{ canceled: boolean; assets?: { uri: string }[] }>;
};

const loadPicker = (): Picker | null => {
  try {
    // Optional peer dep: Expo Go builds may not ship it.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-image-picker") as Picker;
  } catch {
    return null;
  }
};

/**
 * Camera-roll pick → progress photo (local first, then R2 via the API). Without the picker
 * (or permission) it keeps the on-device placeholder entry, as before. Cancel adds nothing.
 */
export const useAddPhoto = () => {
  const addPhoto = useProgressStore((s) => s.addPhoto);
  return useCallback(async () => {
    const picker = loadPicker();
    try {
      if (picker && (await picker.requestMediaLibraryPermissionsAsync()).granted) {
        const result = await picker.launchImageLibraryAsync({ mediaTypes: "images", quality: 0.7 });
        if (result.canceled) return;
        const uri = result.assets?.[0]?.uri;
        if (uri) {
          await addPhoto({ uri });
          haptics.success();
          return;
        }
      }
    } catch {
      // fall through to the on-device entry
    }
    await addPhoto();
    Alert.alert(PROGRESS.added, PROGRESS.savedOffline);
  }, [addPhoto]);
};
