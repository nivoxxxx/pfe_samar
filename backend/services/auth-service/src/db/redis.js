import Redis from 'ioredis';
import RedisMock from 'ioredis-mock';
import { createLogger, env } from '../../../libs/common/index.js';

const logger = createLogger('auth-service:redis');
let redis = null;

/**
 * Initialize Redis connection
 */
export async function initRedis() {
  try {
    if (env.USE_INMEM_REDIS) {
      logger.info('Using in-memory Redis');
      redis = new RedisMock();
    } else {
      logger.info('Connecting to Redis', { url: env.REDIS_URL });
      redis = new Redis(env.REDIS_URL);
    }

    redis.on('error', (error) => {
      logger.error('Redis error', { error: error.message });
    });

    redis.on('connect', () => {
      logger.info('Redis connected successfully');
    });

    // Test connection
    await redis.ping();
    logger.info('Redis connection verified');
  } catch (error) {
    logger.error('Redis connection failed', { error: error.message });
    throw error;
  }
}

/**
 * Get Redis client
 */
export function getRedis() {
  if (!redis) {
    throw new Error('Redis not initialized');
  }
  return redis;
}

/**
 * Close Redis connection
 */
export async function closeRedis() {
  if (redis) {
    await redis.quit();
    logger.info('Redis connection closed');
  }
}

