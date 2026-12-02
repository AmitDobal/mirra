import { Redirect } from "expo-router";

import { MotionPreviewScreen } from "@/ui/motion/dev/MotionPreviewScreen";

/** Dev-only AMI-187 motion primitives preview. Release builds redirect home. */
const DevMotion = () => (__DEV__ ? <MotionPreviewScreen /> : <Redirect href="/" />);

export default DevMotion;
