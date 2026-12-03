/**
 * Scan failure copy (r4 §3.4 / §4.4: titles ≤5 words, bodies ≤8). Pure: no RN or API-client
 * imports, so it runs under `tsx --test`. API errors are matched by shape (`status`), not class.
 */
export type SnapFailKind = "permission" | "credits" | "pro" | "network" | "unreadable" | "timeout" | "generic";

export type SnapFailure = {
  readonly kind: SnapFailKind;
  readonly title: string;
  readonly body: string;
};

export const FAILURES: Readonly<Record<SnapFailKind | "empty", SnapFailure>> = {
  permission: { kind: "permission", title: "Camera access is off", body: "Allow camera or photos in Settings." },
  credits: { kind: "credits", title: "AI scans used up", body: "Log it manually. It still counts." },
  // AMI-224 hard paywall (403 pro_required): scans need Pro; manual logging stays free.
  pro: { kind: "pro", title: "Scans are part of Pro", body: "Log it manually. It still counts." },
  network: { kind: "network", title: "No connection", body: "Check your signal and try again." },
  unreadable: { kind: "unreadable", title: "Couldn't read that photo", body: "Try a closer, brighter shot." },
  empty: { kind: "unreadable", title: "No food found", body: "Try a closer shot, or describe it." },
  timeout: { kind: "timeout", title: "Scan took too long", body: "Try again, or describe it." },
  generic: { kind: "generic", title: "Scan didn't finish", body: "Try again, describe it, or log it." },
};

export const permissionFailure = (): SnapFailure => FAILURES.permission;
export const emptyFailure = (): SnapFailure => FAILURES.empty;

/** Thrown by `withTimeout` when the estimate does not answer in time. */
export class SnapTimeoutError extends Error {
  constructor() {
    super("snap estimate timed out");
    this.name = "SnapTimeoutError";
  }
}

/** Vision + upload can be slow on cellular; past this the user gets the timeout fail view. */
export const SCAN_TIMEOUT_MS = 45_000;

/** Reject with `SnapTimeoutError` if `p` has not settled within `ms`. */
export const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const id = setTimeout(() => reject(new SnapTimeoutError()), ms);
    p.then(
      (v) => {
        clearTimeout(id);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(id);
        reject(e);
      },
    );
  });

/** RN / Expo fetch failures arrive as plain Errors with these messages. */
const NETWORK_RE = /network|fetch failed|could not connect|offline|timed out|internet/i;

const statusOf = (err: unknown): number | null => {
  if (!(err instanceof Error)) return null;
  const s = (err as { status?: unknown }).status;
  return typeof s === "number" ? s : null;
};

/** Map any estimate/upload error to user copy. No raw server text. */
export const toSnapFailure = (err: unknown): SnapFailure => {
  if (err instanceof SnapTimeoutError) return FAILURES.timeout;
  const status = statusOf(err);
  if (status === 402 || status === 429) return FAILURES.credits;
  if (status === 403) return FAILURES.pro;
  if (status === 400 || status === 413 || status === 422) return FAILURES.unreadable;
  if (status === 408 || status === 504) return FAILURES.timeout;
  if (status !== null) return FAILURES.generic;
  if (err instanceof TypeError || (err instanceof Error && NETWORK_RE.test(err.message))) {
    return FAILURES.network;
  }
  return FAILURES.generic;
};

/** Which fail-view buttons apply (labels unchanged from r3). */
export const failActions = (kind: SnapFailKind) => ({
  retry: kind !== "credits" && kind !== "pro" && kind !== "permission",
  describe: kind !== "credits" && kind !== "pro",
});
