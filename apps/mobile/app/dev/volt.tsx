import { Redirect, useLocalSearchParams } from "expo-router";

import { VoltPreview } from "@/ui/motion/dev/VoltPreview";

/** Dev-only Volt preview; new deep-link params remount it. Release builds redirect home. */
const DevVolt = () => {
  const params = useLocalSearchParams();
  return __DEV__ ? <VoltPreview key={JSON.stringify(params)} /> : <Redirect href="/" />;
};

export default DevVolt;
