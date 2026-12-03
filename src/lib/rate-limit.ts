import { createHash } from "node:crypto";

// Counters live in Upstash Redis. Without its keys (local development) they
// fall back to this process's memory, which is not shared between instances.
const memory = new Map<string, { count: number; expiresAt: number }>();

// INCR and EXPIRE together, so a counter can never be left without an expiry.
const INCREMENT = `local c = redis.call('INCR', KEYS[1])
if c == 1 or c == tonumber(ARGV[2]) then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return c`;

async function redis(command: (string | number)[]): Promise<unknown> {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Rate limiter returned ${response.status}`);
  return ((await response.json()) as { result: unknown }).result;
}

const hasRedis = () =>
  Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );

// Keyed hash, so phone numbers, emails and IDs never reach the rate limiter.
const hashKey = (key: string) =>
  `quest:${createHash("sha256")
    .update((process.env.ID_HASH_SECRET ?? "") + key)
    .digest("hex")}`;

/**
 * Counts one attempt. Returns false once there have been more than `max` in
 * the window. Reaching `max` restarts the window, so it doubles as a lockout.
 */
export async function attempt(
  key: string,
  max: number,
  windowSeconds: number,
): Promise<boolean> {
  const id = hashKey(key);
  if (hasRedis()) {
    const count = await redis(["EVAL", INCREMENT, 1, id, windowSeconds, max]);
    return Number(count) <= max;
  }
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.expiresAt <= now) memory.delete(k);
  }
  const current = memory.get(id);
  const live = current && current.expiresAt > now ? current : undefined;
  const count = (live?.count ?? 0) + 1;
  const expiresAt =
    !live || count === max ? now + windowSeconds * 1000 : live.expiresAt;
  memory.set(id, { count, expiresAt });
  return count <= max;
}

export async function clearAttempts(key: string): Promise<void> {
  const id = hashKey(key);
  if (hasRedis()) await redis(["DEL", id]);
  else memory.delete(id);
}
