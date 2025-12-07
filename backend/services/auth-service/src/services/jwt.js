import jwt from 'jsonwebtoken';
import { env } from '../../../libs/common/index.js';
import { getDb } from '../db/index.js';

/**
 * Generate JWT token
 * Fetches user roles from database
 * TODO: Implement refresh token strategy
 * TODO: Add token rotation
 * TODO: Store refresh tokens in Redis/database
 */
export async function generateJWT(email, logger) {
  let roles = ['pre-sales']; // Default role
  let userId = null;
  
  try {
    // Fetch user from database to get actual roles
    const db = getDb();
    const user = await db.collection('users').findOne({ 
      email: email.toLowerCase() 
    });
    
    if (user) {
      roles = user.roles || ['pre-sales'];
      userId = user._id.toString();
      logger.debug('User roles fetched from database', { email, roles });
    } else {
      logger.warn('User not found in database, using default roles', { email });
    }
  } catch (error) {
    // If database is not available, use default roles
    logger.warn('Could not fetch user roles from database, using defaults', { 
      email, 
      error: error.message 
    });
  }
  
  const payload = {
    sub: email,
    userId,
    roles,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + env.JWT_EXP_SECONDS,
  };

  try {
    const token = jwt.sign(payload, env.JWT_SECRET, {
      algorithm: 'HS256',
    });

    logger.debug('JWT generated', { email, roles, exp: payload.exp });

    // TODO: Store refresh token in Redis/database
    // const refreshToken = generateRefreshToken(email);
    // await storeRefreshToken(email, refreshToken);

    return token;
  } catch (error) {
    logger.error('JWT generation error', { error: error.message });
    throw error;
  }
}

/**
 * Verify JWT token
 */
export function verifyJWT(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    }
    throw error;
  }
}

