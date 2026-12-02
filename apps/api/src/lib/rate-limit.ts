/**
 * Fixed-window counter on D1 `rate_limits` (atomic upsert). Returns true while under `max`.
 */
export const hitRateLimit = async (
  d1: D1Database,
  key: string,
  max: number,
  windowMs: number,
  nowMs: number = Date.now(),
): Promise<boolean> => {
  const row = await d1
    .prepare(
      `INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start < ?3 THEN 1 ELSE rate_limits.count + 1 END,
         window_start = CASE WHEN rate_limits.window_start < ?3 THEN ?2 ELSE rate_limits.window_start END
       RETURNING count`,
    )
    .bind(key, nowMs, nowMs - windowMs)
    .first<{ count: number }>();
  return Number(row?.count ?? 0) <= max;
};
