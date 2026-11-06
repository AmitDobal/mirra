import { Redirect } from "expo-router";

import { VisualPreview } from "@/ui/visual/dev/VisualPreview";

/** Dev-only AMI-202 visual primitives preview. Release builds redirect home. */
const DevVisual = () => (__DEV__ ? <VisualPreview /> : <Redirect href="/" />);

export default DevVisual;
