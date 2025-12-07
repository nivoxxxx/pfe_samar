/**
 * Bot blocking middleware
 * TODO: Enhance with ML-based bot detection
 * TODO: Integrate with threat intelligence feeds
 */

const BLACKLISTED_USER_AGENTS = [
  'bot',
  'crawler',
  'spider',
  'scraper',
  'curl',
  'wget',
  'python-requests',
];

const SUSPICIOUS_PATTERNS = [
  /^$/, // Empty user agent
  /^[a-z]{1,3}$/i, // Very short user agents
];

function isBlacklistedUserAgent(userAgent) {
  if (!userAgent) return true;
  const lower = userAgent.toLowerCase();
  return BLACKLISTED_USER_AGENTS.some((pattern) => lower.includes(pattern));
}

function matchesSuspiciousPattern(userAgent) {
  return SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(userAgent));
}

export function botBlocking(logger) {
  return (req, res, next) => {
    const userAgent = req.get('user-agent') || '';

    // Check blacklist
    if (isBlacklistedUserAgent(userAgent)) {
      logger.warn('Blocked request - blacklisted user agent', {
        ip: req.ip,
        userAgent,
        path: req.path,
      });
      return res.status(403).json({
        error: {
          code: 'BOT_DETECTED',
          message: 'Access denied',
        },
      });
    }

    // Check suspicious patterns
    if (matchesSuspiciousPattern(userAgent)) {
      logger.warn('Blocked request - suspicious pattern', {
        ip: req.ip,
        userAgent,
        path: req.path,
      });
      return res.status(403).json({
        error: {
          code: 'BOT_DETECTED',
          message: 'Access denied',
        },
      });
    }

    // TODO: Add additional heuristics:
    // - Request frequency analysis
    // - Missing or suspicious headers
    // - Geographic anomaly detection
    // - Behavioral analysis

    next();
  };
}

