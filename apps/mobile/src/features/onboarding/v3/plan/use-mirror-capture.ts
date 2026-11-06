/**
 * Mirror selfie capture + upload (moved out of `app/(onboarding)/mirror.tsx`, AMI-196; logic
 * unchanged from AMI-177): front camera with library fallback, closing the camera stays put,
 * upload to R2 through the media service, retry / continue-anyway on failure.
 */
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Alert } from "react-native";

import { useOnboardingStore } from "../../store";
import { uploadMirrorSelfie } from "../../services/upload-mirror";

const PICK = { mediaTypes: ["images"] as ImagePicker.MediaType[], quality: 0.8, allowsEditing: true, aspect: [3, 4] as [number, number] };

export const useMirrorCapture = ({ onDone, onCaptured }: { onDone: (skipped: boolean) => void; onCaptured?: () => void }) => {
  const mirrorUri = useOnboardingStore((s) => s.mirrorUri);
  const setMirrorSkipped = useOnboardingStore((s) => s.setMirrorSkipped);
  const setMirrorUri = useOnboardingStore((s) => s.setMirrorUri);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);

  const finish = (skipped: boolean) => {
    setMirrorSkipped(skipped);
    if (skipped) setMirrorUri(null);
    onDone(skipped);
  };

  const saveUri = (uri: string) => {
    setMirrorUri(uri);
    setMirrorSkipped(false);
    setUploadFailed(false);
    onCaptured?.();
  };

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Photos needed", "Allow photo library access to pick a mirror selfie.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync(PICK);
    if (!result.canceled && result.assets[0]?.uri) saveUri(result.assets[0].uri);
  };

  const libraryAction = { text: "Choose photo", onPress: () => void pickFromLibrary() };

  const capture = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      if (cam.granted) {
        const result = await ImagePicker.launchCameraAsync({ ...PICK, cameraType: ImagePicker.CameraType.front });
        // User closed the camera: stay on this screen, no alert (AMI-177).
        if (!result.canceled && result.assets[0]?.uri) saveUri(result.assets[0].uri);
        return;
      }
      Alert.alert("Camera unavailable", "Allow camera access in Settings, or use a photo from your library instead.", [
        { text: "Cancel", style: "cancel" },
        libraryAction,
      ]);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not open camera";
      Alert.alert("Camera", message, [{ text: "Cancel", style: "cancel" }, libraryAction]);
    } finally {
      setBusy(false);
    }
  };

  /** Upload to R2 via the media API; on failure stay here with retry / continue-anyway. */
  const uploadAndContinue = async () => {
    if (uploading) return;
    setUploading(true);
    setUploadFailed(false);
    const ok = await uploadMirrorSelfie();
    setUploading(false);
    if (ok) finish(false);
    else setUploadFailed(true);
  };

  return {
    mirrorUri,
    uploading,
    uploadFailed,
    locked: busy || uploading,
    capture: () => void capture(),
    /** Primary CTA: upload when a photo exists, else open the camera. */
    primary: () => (mirrorUri ? void uploadAndContinue() : void capture()),
    skip: () => finish(true),
    continueAnyway: () => finish(false),
  };
};
