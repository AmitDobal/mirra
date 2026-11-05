/**
 * Tiny port to Volt (AMI-194): the quiz shell talks to Volt only through this, so it never
 * imports `features/volt/**` (AMI-192). Default is a no-op; AMI-195 binds the real store
 * with `bindVoltPort(...)` when `VoltHost` mounts.
 */
import type { GoalId } from "../types";

export type VoltReaction = "cheer" | "think" | "celebrate" | "nudge" | "idle";

export type VoltPort = {
  readonly react: (state: VoltReaction, flavor?: GoalId | null) => void;
  readonly lookAt: (point: { readonly x: number; readonly y: number }) => void;
};

export const NOOP_VOLT: VoltPort = { react: () => undefined, lookAt: () => undefined };

let port: VoltPort = NOOP_VOLT;

export const bindVoltPort = (next: VoltPort | null): void => {
  port = next ?? NOOP_VOLT;
};

export const voltPort = (): VoltPort => port;
