import { AuthenticationError } from '../../../libs/common/error.js';
import { verifyJWT } from '../services/jwt.js';

/**
 * Authenticate JWT token middleware
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    throw new AuthenticationError('No token provided');
  }

  try {
    const decoded = verifyJWT(token);
    req.user = decoded;
    next();
  } catch (error) {
    throw new AuthenticationError(error.message);
  }
}

