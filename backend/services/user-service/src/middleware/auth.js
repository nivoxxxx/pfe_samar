import { AuthenticationError } from '../../../libs/common/error.js';
import jwt from 'jsonwebtoken';
import { env } from '../../../libs/common/index.js';

/**
 * Authenticate JWT token middleware
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    throw new AuthenticationError('No token provided');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    throw new AuthenticationError(error.message);
  }
}

