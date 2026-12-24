import { LIMITS } from '../src/engine/index.js';

/** Runs something with lower limits, because models as large as the real ones take seconds to check. */
export async function withLimits<T>(lower: Partial<Record<keyof typeof LIMITS, number>>, run: () => T | Promise<T>): Promise<T> {
  const before = { ...LIMITS };
  Object.assign(LIMITS, lower);
  try {
    return await run();
  } finally {
    Object.assign(LIMITS, before);
  }
}
