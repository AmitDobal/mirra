/**
 * After a store purchase / restore, Pro must come from the API (RevenueCat webhook or the
 * server-side REST sync), never from the device. Pure so it tests in Node (AMI-218).
 */
const ENTITLED = new Set(["trial", "active", "grace"]);

export type ServerConfirmDeps = {
  /** POST /v1/me/subscription/sync (server asks RevenueCat). Failures are ignored. */
  readonly sync: () => Promise<unknown>;
  /** Fresh GET /v1/me → entitlement status. */
  readonly readStatus: () => Promise<string | null>;
  readonly sleep?: (ms: number) => Promise<void>;
  /** Re-reads of /v1/me while the webhook is in flight. */
  readonly attempts?: number;
  readonly delayMs?: number;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Server status once entitled, else the last status seen (null = API unreachable). */
export const confirmProWithServer = async (deps: ServerConfirmDeps): Promise<string | null> => {
  const sleep = deps.sleep ?? wait;
  const attempts = Math.max(1, deps.attempts ?? 3);
  await deps.sync().catch(() => undefined);
  let last: string | null = null;
  for (let i = 0; i < attempts; i += 1) {
    if (i > 0) await sleep(deps.delayMs ?? 2_000);
    last = await deps.readStatus().catch(() => last);
    if (last && ENTITLED.has(last)) return last;
  }
  return last;
};
