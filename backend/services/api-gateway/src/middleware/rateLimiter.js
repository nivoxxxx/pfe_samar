import Redis from 'ioredis';
import RedisMock from 'ioredis-mock';
import { env } from '../../../libs/common/index.js';

let redis;

// Initialize Redis client (in-memory or real)
function initRedis() {
  if (env.USE_INMEM_REDIS) {
    return new RedisMock();
  }
  return new Redis(env.REDIS_URL);
}

redis = initRedis();

redis.on('error', (err) => {
  console.error('Redis error in rate limiter:', err);
});

/**
 * Global rate limiter middleware
 * TODO: Enhance with per-IP and per-user rate limiting
 * TODO: Add rate limit headers to response
 */
export function rateLimiter(logger) {
  const windowMs = env.RATE_LIMIT_WINDOW_MS;
  const maxRequests = env.RATE_LIMIT_MAX_REQUESTS;

  return async (req, res, next) => {
    try {
      const key = `rate_limit:${req.ip}`;
      const current = await redis.incr(key);

      if (current === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }

      if (current > maxRequests) {
        logger.warn('Rate limit exceeded', { ip: req.ip, path: req.path });
        return res.status(429).json({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
          },
        });
      }

      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - current));
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + windowMs).toISOString());

      next();
    } catch (error) {
      logger.error('Rate limiter error', { error: error.message });
      // Fail open - allow request if rate limiter fails
      next();
    }
  };
}

