import { useLocalSearchParams } from "expo-router";

import { EditorScreen } from "@/features/templates";

/** Edit one workout. */
const EditWorkoutRoute = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditorScreen key={id} id={id} />;
};

export default EditWorkoutRoute;
