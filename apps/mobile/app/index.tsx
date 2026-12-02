import { Redirect, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { SplashSting, useStingGate } from "@/features/onboarding/components/SplashSting";
import { bootRoute } from "@/features/onboarding/motion/boot-sting";
import {
  loadFunnelSnapshot,
  resolveFunnelDestination,
} from "@/features/onboarding/services/funnel-state";
import type { ColdStartDest } from "@/lib/auth/cold-start-route";
import { logger } from "@/lib/logger";

/**
 * Cold open gate (after `_layout` hydrates auth). Consults GET /v1/me
 * (offline → persisted /me cache + local flags):
 * - session + onboarded + entitled → Today
 * - session + onboarded, unentitled → paywall (week-reveal if mid-funnel)
 * - session, not onboarded → resume quiz / reveal (never the auth screen)
 * - no session → welcome (the sting already played here), or week-reveal when a guest plan exists
 *
 * S01c `volt-splash` sting (AMI-197) plays while the decision resolves. A first run waits
 * for the sting (≤ `STING_TIMEOUT_MS`); returning users route as soon as the decision is
 * ready (the sting never holds them); reduced motion never waits.
 */
const Index = () => {
  const [dest, setDest] = useState<ColdStartDest | null>(null);
  const { gate, onEnd, onStart, startedAt } = useStingGate();
  const href = bootRoute(dest, gate);

  useEffect(() => {
    void (async () => {
      const snapshot = await loadFunnelSnapshot();
      const resolved = await resolveFunnelDestination(snapshot);
      logger.info("boot.route", { dest: resolved, resolvedMs: Date.now() - startedAt });
      setDest(resolved);
    })();
  }, [startedAt]);

  const logged = useRef(false);
  useEffect(() => {
    if (!href || logged.current) return;
    logged.current = true;
    logger.info("boot.sting_route", {
      href,
      ms: Date.now() - startedAt,
      stingEnded: gate.stingEnded,
      reduced: gate.reducedMotion,
    });
  }, [href, startedAt, gate.stingEnded, gate.reducedMotion]);

  if (href) return <Redirect href={href as Href} />;
  return <SplashSting onEnd={onEnd} onStart={onStart} />;
};

export default Index;
