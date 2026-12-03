import { ApiError, validationError } from "../lib/errors";
import { hitRateLimit } from "../lib/rate-limit";
import { TEMPLATE_LIMITS } from "../lib/template-limits";

/** AMI-236 shared request guards for `/v1/templates*`. */

type BodyCtx = { req: { header: (name: string) => string | undefined; text: () => Promise<string> } };

const tooLarge = () => validationError(`Body is larger than ${TEMPLATE_LIMITS.maxBodyBytes / 1024} KB`);

/** JSON body capped at 16 KB: `Content-Length` checked before reading, then the real size. */
export const readTemplateBody = async (c: BodyCtx): Promise<unknown> => {
  const declared = Number(c.req.header("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > TEMPLATE_LIMITS.maxBodyBytes) throw tooLarge();
  const text = await c.req.text();
  if (new TextEncoder().encode(text).length > TEMPLATE_LIMITS.maxBodyBytes) throw tooLarge();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw validationError("Body must be JSON");
  }
};

/** 60 writes per hour per user (create, update, duplicate, from-session, delete). */
export const assertTemplateWrite = async (c: { env: { DB: D1Database }; get: (key: "userId") => string }): Promise<void> => {
  const ok = await hitRateLimit(c.env.DB, `tpl_write:${c.get("userId")}`, TEMPLATE_LIMITS.writesPerWindow, TEMPLATE_LIMITS.writeWindowMs);
  if (!ok) throw new ApiError("rate_limited", "Too many workout changes. Try again in a while.", 429);
};
