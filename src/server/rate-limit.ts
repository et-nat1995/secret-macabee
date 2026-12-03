import type { ApiEnv } from "./env";

type Kind = "create" | "join" | "read" | "write";
type Target =
  | { kind: "create"; exchangeId?: never }
  | {
      kind: Exclude<Kind, "create">;
      exchangeId: string;
    };
type Counter = { bucket: string; reset_at: number; hits: number };
type Budget = { bucket: string; resetAt: number; cap: number };

const minute = 60_000;
const hour = 60 * minute;
const rules: Record<Kind, { site: number; exchange?: number; perHour?: number }> = {
  create: { site: 30, perHour: 120 },
  join: { site: 300, exchange: 30 },
  read: { site: 900, exchange: 240 },
  write: { site: 360, exchange: 120 },
};

function resetAfter(now: number, window: number) {
  return (Math.floor(now / window) + 1) * window;
}

async function exchangeBucket(kind: Kind, id: string, resetAt: number) {
  const value = new TextEncoder().encode(`rate/v1/${kind}/${resetAt}/${id.toLowerCase()}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", value));
  return "exchange:" + Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function limited(retryAfter: number) {
  return Response.json(
    { error: { message: "Too many requests. Please wait a moment and try again." } },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

/** Fixed windows. No request address, bearer or user data is inspected or stored. */
export async function rateLimitRequest(
  _request: Request,
  env: ApiEnv,
  target: Target,
  now = Date.now(),
): Promise<Response | null> {
  const rule = rules[target.kind];
  const resetAt = resetAfter(now, minute);
  const siteBucket = `site:${target.kind}:minute`;
  const budgets: Budget[] = [{ bucket: siteBucket, resetAt, cap: rule.site }];
  if (target.exchangeId && rule.exchange) {
    budgets.push({
      bucket: await exchangeBucket(target.kind, target.exchangeId, resetAt),
      resetAt,
      cap: rule.exchange,
    });
  }
  if (rule.perHour) {
    budgets.push({
      bucket: `site:${target.kind}:hour`,
      resetAt: resetAfter(now, hour),
      cap: rule.perHour,
    });
  }

  const args = budgets.flatMap(({ bucket, resetAt, cap }) => [bucket, resetAt, cap]);
  const input = `WITH budgets(bucket, reset_at, cap) AS (VALUES ${budgets.map(() => "(?,?,?)").join(",")})`;
  const atLimit = `SELECT budget.reset_at FROM budgets budget
    JOIN rate_limits used USING (bucket, reset_at) WHERE used.hits >= budget.cap`;
  // SQLite serializes the guarded write. Rejected requests increment no counter,
  // so a burst against a single exchange cannot drain the global allowance.
  const { results } = await env.DB.prepare(
    `${input}
     INSERT INTO rate_limits (bucket, reset_at, hits)
     SELECT bucket, reset_at, 1 FROM budgets WHERE NOT EXISTS (${atLimit})
     ON CONFLICT (bucket, reset_at) DO UPDATE SET hits = rate_limits.hits + 1
     RETURNING bucket, reset_at, hits`,
  )
    .bind(...args)
    .all<Counter>();

  if (results.length === 0) {
    const blocking = await env.DB.prepare(
      `${input} SELECT MAX(reset_at) AS retry_at FROM (${atLimit})`,
    )
      .bind(...args)
      .first<{ retry_at: number | null }>();
    return limited(Math.max(1, Math.ceil(((blocking?.retry_at ?? resetAt) - now) / 1000)));
  }

  // At most one opportunistic bounded cleanup per kind/window for active traffic.
  if (results.some((row) => row.bucket === siteBucket && row.hits === 1)) {
    await env.DB.prepare(
      `DELETE FROM rate_limits WHERE rowid IN (
        SELECT rowid FROM rate_limits WHERE reset_at <= ?
        ORDER BY reset_at LIMIT 512
      )`,
    )
      .bind(now)
      .run()
      .catch(() => {});
  }
  return null;
}
