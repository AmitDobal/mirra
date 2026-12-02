import * as ImagePicker from "expo-image-picker";
import { Alert, Linking } from "react-native";

import { CHECKIN } from "@/content/checkin";

const OPTIONS: ImagePicker.ImagePickerOptions = { quality: 0.7, allowsEditing: false };

/** Camera denied: say so once with a way out, instead of a silent no-op. */
const cameraOff = (): void =>
  Alert.alert(CHECKIN.cameraOff, CHECKIN.cameraOffBody, [
    { text: CHECKIN.cancel, style: "cancel" },
    { text: CHECKIN.settings, onPress: () => void Linking.openSettings() },
  ]);

const fromCamera = async (): Promise<string | null> => {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    cameraOff();
    return null;
  }
  const res = await ImagePicker.launchCameraAsync(OPTIONS);
  return res.canceled ? null : (res.assets[0]?.uri ?? null);
};

const fromLibrary = async (): Promise<string | null> => {
  const res = await ImagePicker.launchImageLibraryAsync({ ...OPTIONS, mediaTypes: ["images"] });
  return res.canceled ? null : (res.assets[0]?.uri ?? null);
};

/** Optional check-in photo: camera or library. Resolves the picked URI, or null if skipped. */
export const pickCheckInPhoto = (): Promise<string | null> =>
  new Promise((resolve) => {
    const done = (task: () => Promise<string | null>) => () =>
      void task()
        .then(resolve)
        .catch(() => resolve(null));
    Alert.alert(CHECKIN.photoSheetTitle, undefined, [
      { text: CHECKIN.takePhoto, onPress: done(fromCamera) },
      { text: CHECKIN.library, onPress: done(fromLibrary) },
      { text: CHECKIN.cancel, style: "cancel", onPress: () => resolve(null) },
    ]);
  });
