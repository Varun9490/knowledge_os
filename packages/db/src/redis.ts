// ============================================
// Redis Client (Upstash REST) — knowledge-os-varun
// Uses @upstash/redis for cache and queue operations
// ============================================

import { Redis } from '@upstash/redis';
import { env } from '@knowledge-os-varun/config';

let redis: Redis | null = null;

/** Get the Upstash Redis client (lazy singleton) */
export function getRedis(): Redis {
  if (!redis) {
    if (!env.redis.restUrl || !env.redis.restToken) {
      console.warn('[Redis] Upstash credentials not configured — using no-op fallback');
      // Return a proxy that silently returns null for all operations
      return new Proxy({} as Redis, {
        get: () => async () => null,
      });
    }

    redis = new Redis({
      url: env.redis.restUrl,
      token: env.redis.restToken,
    });
  }
  return redis;
}

/** Cache operations helper */
export const cache = {
  /** Get a cached value */
  async get<T = string>(key: string): Promise<T | null> {
    try {
      return await getRedis().get<T>(key);
    } catch {
      return null;
    }
  },

  /** Set a cached value with optional TTL in seconds */
  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await getRedis().set(key, JSON.stringify(value), { ex: ttlSeconds });
      } else {
        await getRedis().set(key, JSON.stringify(value));
      }
    } catch (err) {
      console.warn(`[Redis] Cache set failed for ${key}:`, (err as Error).message);
    }
  },

  /** Delete a cached value */
  async del(key: string): Promise<void> {
    try {
      await getRedis().del(key);
    } catch {
      // silently ignore
    }
  },

  /** Increment a counter */
  async incr(key: string): Promise<number> {
    try {
      return await getRedis().incr(key);
    } catch {
      return 0;
    }
  },

  /** Check if Redis is connected */
  async healthCheck(): Promise<boolean> {
    try {
      const pong = await getRedis().ping();
      return pong === 'PONG';
    } catch {
      return false;
    }
  },
};
