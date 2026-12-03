import { apiFetch } from "./client";
import type { CheckIn, CreateCheckInBody } from "./types";

export const createCheckIn = (body: CreateCheckInBody) =>
  apiFetch<CheckIn>("/v1/check-ins", { method: "POST", body });

/** Newest-first page of check-ins (default 20); pass `nextCursor` to continue. */
export const listCheckInsApi = (cursor?: string | null, limit = 20) =>
  apiFetch<{ items: CheckIn[]; nextCursor: string | null }>("/v1/check-ins", {
    query: { limit, cursor },
  });

/**
 * Check-ins for a date range (AMI-236 adds `from` / `to`; spec r6-discoverability §6.3 item 8).
 * AMI-236 may also add the plain answers (`verdict`, `sleep`, `energy`) to each item.
 */
export type CheckInHistoryItem = CheckIn & {
  readonly verdict?: string | null;
  readonly sleep?: string | null;
  readonly energy?: number | null;
};

export const listCheckInsRangeApi = (range: { readonly from: string; readonly to: string }, cursor?: string | null) =>
  apiFetch<{ items: CheckInHistoryItem[]; nextCursor?: string | null }>("/v1/check-ins", {
    query: { from: range.from, to: range.to, cursor, limit: 50 },
    // The list route ships with AMI-236; until then a 404 is an empty list, not an error log.
    quiet: true,
  });
