/**
 * Centralized logging utility
 * TODO: Integrate with structured logging service (e.g., Winston, Pino) for production
 */

const logLevels = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
};

const currentLogLevel = process.env.LOG_LEVEL || 'INFO';

function formatTimestamp() {
  return new Date().toISOString();
}

function formatMessage(level, service, message, meta = {}) {
  const timestamp = formatTimestamp();
  const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level}] [${service}] ${message}${metaStr}`;
}

function shouldLog(level) {
  return logLevels[level] <= logLevels[currentLogLevel];
}

function createLogger(serviceName) {
  return {
    error: (message, meta) => {
      if (shouldLog('ERROR')) {
        console.error(formatMessage('ERROR', serviceName, message, meta));
      }
    },
    warn: (message, meta) => {
      if (shouldLog('WARN')) {
        console.warn(formatMessage('WARN', serviceName, message, meta));
      }
    },
    info: (message, meta) => {
      if (shouldLog('INFO')) {
        console.info(formatMessage('INFO', serviceName, message, meta));
      }
    },
    debug: (message, meta) => {
      if (shouldLog('DEBUG')) {
        console.debug(formatMessage('DEBUG', serviceName, message, meta));
      }
    },
  };
}

export default createLogger;

