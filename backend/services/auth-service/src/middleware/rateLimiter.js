import { getRedis } from '../db/redis.js';
import { env } from '../../../libs/common/index.js';

/**
 * Per-IP and per-account rate limiter for auth endpoints
 */
export function rateLimiter(req, res, next) {
  // TODO: Implement per-IP and per-account rate limiting
  // Use Redis to track:
  // - rate_limit:login:ip:{ip} - per IP attempts
  // - rate_limit:login:account:{email} - per account attempts
  // Implement exponential backoff on repeated failures
  
  // For now, just pass through
  next();
}

