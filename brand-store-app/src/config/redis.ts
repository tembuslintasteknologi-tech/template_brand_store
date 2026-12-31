import { Redis } from 'ioredis';
import RedisMock from 'ioredis-mock';

let redisClient: any = null;
let usingMock = false;

/**
 * REDIS_URL eksplisit memakai Redis nyata. Tanpa itu, development/test memakai mock
 * in-memory; productionGuard mewajibkan REDIS_URL di production agar tidak pernah
 * diam-diam memakai mock per-proses (rate limit dan sesi harus lintas instance).
 */
export function getRedisClient() {
  if (!redisClient) {
    const url = (process.env.REDIS_URL ?? '').trim();
    if (url) {
      usingMock = false;
      redisClient = new Redis(url, {
        connectTimeout: 2000,
        maxRetriesPerRequest: 1,
        retryStrategy: (times: number) => Math.min(times * 200, 2000),
      });
    } else {
      usingMock = true;
      redisClient = new RedisMock();
    }
  }
  return redisClient;
}

export function isRedisMock(): boolean {
  return usingMock;
}

export async function redisPing(): Promise<boolean> {
  try {
    const client = getRedisClient();
    return (await client.ping()) === 'PONG';
  } catch {
    return false;
  }
}

export async function ensureRedisConnected(): Promise<any> {
  return getRedisClient();
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    usingMock = false;
  }
}
