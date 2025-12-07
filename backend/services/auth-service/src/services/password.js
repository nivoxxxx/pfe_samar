import bcrypt from 'bcrypt';
import { env } from '../../../libs/common/index.js';
import { getDb } from '../db/index.js';

/**
 * Verify password against stored hash
 * Checks database first, falls back to env variable for backward compatibility
 */
export async function verifyPassword(email, password) {
  try {
    // Try to get user from database first
    const db = getDb();
    const user = await db.collection('users').findOne({ 
      email: email.toLowerCase(),
      status: { $ne: 'suspended' } // Don't allow suspended users to login
    });
    
    if (user && user.passwordHash) {
      // Verify password against database hash
      const isValid = await bcrypt.compare(password, user.passwordHash);
      
      if (isValid) {
        // Update last login metadata
        await db.collection('users').updateOne(
          { _id: user._id },
          {
            $set: {
              'metadata.lastLogin': new Date(),
              'metadata.failedLoginAttempts': 0,
            },
            $inc: {
              'metadata.loginCount': 1,
            },
          }
        );
      } else {
        // Increment failed login attempts
        await db.collection('users').updateOne(
          { _id: user._id },
          {
            $inc: {
              'metadata.failedLoginAttempts': 1,
            },
          }
        );
        
        // Auto-suspend after too many failed attempts (e.g., 10)
        if (user.metadata?.failedLoginAttempts >= 9) {
          await db.collection('users').updateOne(
            { _id: user._id },
            {
              $set: {
                status: 'suspended',
                'metadata.suspendedAt': new Date(),
                'metadata.suspendedReason': 'Too many failed login attempts',
              },
            }
          );
        }
      }
      
      return isValid;
    }
    
    // Fallback to env variable for backward compatibility (legacy auth)
    // This allows the system to work even before admin is seeded
    const storedHash = env.SAMPLE_USER_HASH;
    if (storedHash) {
      const isValid = await bcrypt.compare(password, storedHash);
      return isValid;
    }
    
    return false;
  } catch (error) {
    // If database is not initialized yet, fall back to env variable
    if (error.message === 'Database not initialized') {
      const storedHash = env.SAMPLE_USER_HASH;
      if (storedHash) {
        try {
          const isValid = await bcrypt.compare(password, storedHash);
          return isValid;
        } catch (err) {
          console.error('Password verification error:', err);
          return false;
        }
      }
    }
    
    console.error('Password verification error:', error);
    return false;
  }
}

/**
 * Hash password (for future use in password reset)
 */
export async function hashPassword(password) {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

