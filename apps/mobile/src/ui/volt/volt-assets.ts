import type { ImageSourcePropType } from "react-native";

import type { VoltPose } from "./volt-poses";

/** Pose art: 512 px square transparent WebP (2x of the largest 240 pt slot). */
export const VOLT_ART: Record<VoltPose, ImageSourcePropType> = {
  idle: require("../../../assets/volt/volt-idle.webp"),
  cheer: require("../../../assets/volt/volt-cheer.webp"),
  push: require("../../../assets/volt/volt-push.webp"),
  rest: require("../../../assets/volt/volt-rest.webp"),
  celebrate: require("../../../assets/volt/volt-celebrate.webp"),
  think: require("../../../assets/volt/volt-think.webp"),
  sad: require("../../../assets/volt/volt-sad.webp"),
};
