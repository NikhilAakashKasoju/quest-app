export class TimeoutError extends Error {}

/**
 * Stops waiting after `ms`. The work itself may still finish, so callers must
 * not assume that nothing happened.
 */
export async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError("Timed out")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
