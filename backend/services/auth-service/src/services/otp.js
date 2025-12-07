import crypto from 'crypto';
import { env } from '../../../libs/common/index.js';
import { getRedis } from '../db/redis.js';

/**
 * Generate 6-digit OTP
 */
export function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * Store OTP in Redis with TTL
 * Returns otpId for later verification
 */
export async function storeOTP(email, otp, logger) {
  const redis = getRedis();
  const otpId = crypto.randomUUID();
  const key = `otp:${otpId}`;
  
  const data = {
    email,
    otp,
    attempts: 0,
    createdAt: new Date().toISOString(),
  };

  try {
    await redis.setex(key, env.OTP_TTL_SECONDS, JSON.stringify(data));
    logger.debug('OTP stored', { otpId, email, ttl: env.OTP_TTL_SECONDS });
    return otpId;
  } catch (error) {
    logger.error('Failed to store OTP', { error: error.message });
    throw error;
  }
}

/**
 * Verify OTP from Redis
 * Increments attempt counter and validates
 */
export async function verifyOTP(otpId, email, otp, logger) {
  const redis = getRedis();
  const key = `otp:${otpId}`;

  try {
    const dataStr = await redis.get(key);
    if (!dataStr) {
      logger.warn('OTP not found or expired', { otpId });
      return false;
    }

    const data = JSON.parse(dataStr);

    // Verify email matches
    if (data.email !== email) {
      logger.warn('OTP email mismatch', { otpId, expected: data.email, provided: email });
      return false;
    }

    // Check attempts
    if (data.attempts >= env.OTP_MAX_ATTEMPTS) {
      logger.warn('OTP max attempts exceeded', { otpId, email });
      await redis.del(key);
      return false;
    }

    // Increment attempts
    data.attempts += 1;
    await redis.setex(key, env.OTP_TTL_SECONDS, JSON.stringify(data));

    // Verify OTP
    if (data.otp !== otp) {
      logger.warn('OTP mismatch', { otpId, email, attempts: data.attempts });
      return false;
    }

    logger.debug('OTP verified successfully', { otpId, email });
    return true;
  } catch (error) {
    logger.error('OTP verification error', { error: error.message });
    return false;
  }
}

/**
 * Delete OTP from Redis
 */
export async function deleteOTP(otpId, logger) {
  const redis = getRedis();
  const key = `otp:${otpId}`;
  
  try {
    await redis.del(key);
    logger.debug('OTP deleted', { otpId });
  } catch (error) {
    logger.error('Failed to delete OTP', { error: error.message });
  }
}

