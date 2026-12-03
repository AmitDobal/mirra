import { router } from "expo-router";

import { NOT_READY } from "@/content/guide";
import { EmptyState, Screen, ScreenHeader } from "@/ui/kit";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/today");
};

/**
 * Any path with no screen yet lands here instead of Expo Router's "Unmatched Route" page.
 * AMI-238 links to `/templates` (My workouts) by path only; AMI-237 adds that route, and
 * from then on this screen is never reached from the app.
 */
const NotFoundScreen = () => (
  <Screen header={<ScreenHeader onBack={handleBack} />}>
    <EmptyState pose="think" title={NOT_READY.title} hint={NOT_READY.line} action={{ label: NOT_READY.back, onPress: handleBack }} />
  </Screen>
);

export default NotFoundScreen;
