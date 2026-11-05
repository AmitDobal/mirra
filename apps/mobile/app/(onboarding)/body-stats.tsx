import { Redirect, type Href } from "expo-router";

import { LEGACY_REDIRECTS } from "@/features/onboarding/flow/flow-nav";

/** v2 S05 route: split into sex / age / height / weight in v3 (AMI-194). Old links land on sex. */
const BodyStatsRedirect = () => <Redirect href={LEGACY_REDIRECTS["body-stats"] as Href} />;

export default BodyStatsRedirect;
