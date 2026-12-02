const enc = new TextEncoder();

const digest = async (s: string): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));

/**
 * Constant-time check of `Authorization: Bearer <secret>`. Both sides are hashed first, so
 * length and content differences take the same time. Unset / empty secret = always false.
 */
export const bearerMatches = async (header: string | null | undefined, secret: string | null | undefined): Promise<boolean> => {
  const want = secret?.trim();
  if (!want) return false;
  const got = header?.trim().replace(/^Bearer\s+/i, "") ?? "";
  const [a, b] = await Promise.all([digest(got), digest(want)]);
  let diff = got.length === 0 ? 1 : 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i]! ^ b[i]!;
  return diff === 0;
};
