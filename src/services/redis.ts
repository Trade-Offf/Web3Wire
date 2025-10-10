import Redis from 'ioredis';
import logger from '@/utils/logger';

const redisUrl = process.env.REDIS_URL || '';

export const redis = redisUrl ? new Redis(redisUrl) : null;

export async function pingRedis(): Promise<boolean> {
  try {
    if (!redis) return false;
    await redis.ping();
    return true;
  } catch (e) {
    logger.warn({ err: e }, 'Redis ping failed');
    return false;
  }
}
