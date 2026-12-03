import { useLocalSearchParams } from "expo-router";

import { EditorScreen } from "@/features/templates";

/** New workout. `?draft=1`: the editor already holds a Volt draft (`Edit first`). */
const NewWorkoutRoute = () => {
  const { draft } = useLocalSearchParams<{ draft?: string }>();
  return <EditorScreen draft={draft === "1"} />;
};

export default NewWorkoutRoute;
