/**
 * My workouts: API failure → what the screen should say and do (AMI-237). Errors are matched by
 * shape (`status`, `code`), not class, so this file is pure and runs under `tsx --test`.
 */
import { TEMPLATE_ERRORS } from "@/content/templates";

export type TemplateErrorKind = "limit" | "conflict" | "gone" | "offline" | "rate" | "invalid" | "unknown";

const fieldOf = (err: unknown, key: "status" | "code"): unknown =>
  err && typeof err === "object" ? (err as Record<string, unknown>)[key] : undefined;

/**
 * - `limit`: 409 `limit_reached` (50 workouts)
 * - `conflict`: 409 with any other code (stale `version`, edited on another device)
 * - `gone`: 404 (deleted elsewhere)
 * - `offline`: no HTTP status at all (fetch threw: no network, timeout)
 */
export const templateErrorKind = (err: unknown): TemplateErrorKind => {
  const status = fieldOf(err, "status");
  if (typeof status !== "number") return "offline";
  if (status === 409) return fieldOf(err, "code") === "limit_reached" ? "limit" : "conflict";
  if (status === 404) return "gone";
  if (status === 429) return "rate";
  if (status === 400 || status === 413 || status === 422) return "invalid";
  return "unknown";
};

export const templateErrorText = (kind: TemplateErrorKind, maxTemplates: number): string =>
  kind === "limit" ? TEMPLATE_ERRORS.limit(maxTemplates) : TEMPLATE_ERRORS[kind];

/** A delete that answers 404 already happened (second device, double tap): treat as done. */
export const deleteSucceeded = (err: unknown): boolean => templateErrorKind(err) === "gone";
