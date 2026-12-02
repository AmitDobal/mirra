import { Redirect, useLocalSearchParams, type Href } from "expo-router";

import { isReflectId, REFLECT_RENDERERS } from "@/features/onboarding/v3/reflect/registry";

/** Give-back R0..R5 (arch v3 §3). Unknown ids fall back to the start of the quiz. */
const ReflectRoute = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!isReflectId(id)) return <Redirect href={"/(onboarding)/goal" as Href} />;
  const Renderer = REFLECT_RENDERERS[id];
  return <Renderer />;
};

export default ReflectRoute;
