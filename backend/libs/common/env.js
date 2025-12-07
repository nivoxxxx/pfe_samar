/**
 * Environment variable validation and defaults
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get the directory of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file from backend directory (two levels up from libs/common)
config({ path: join(__dirname, '../../.env') });

function getEnv(key, defaultValue = null, required = false) {
  const value = process.env[key];
  // Treat empty strings as missing values
  if (required && (!value || value.trim() === '') && defaultValue === null) {
    throw new Error(`Required environment variable ${key} is not set`);
  }
  return (value && value.trim() !== '') ? value : defaultValue;
}

function getEnvAsNumber(key, defaultValue = null, required = false) {
  const value = getEnv(key, defaultValue, required);
  if (value === null) return null;
  const num = parseInt(value, 10);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${key} must be a valid number`);
  }
  return num;
}

function getEnvAsBoolean(key, defaultValue = false) {
  const value = getEnv(key, defaultValue.toString());
  return value === 'true' || value === '1';
}

export const env = {
  // Service ports
  API_GATEWAY_PORT: getEnvAsNumber('API_GATEWAY_PORT', 5000),
  AUTH_SERVICE_PORT: getEnvAsNumber('AUTH_SERVICE_PORT', 5001),
  USER_SERVICE_PORT: getEnvAsNumber('USER_SERVICE_PORT', 5002),
  LEADS_SERVICE_PORT: getEnvAsNumber('LEADS_SERVICE_PORT', 5003),
  VM_SERVICE_PORT: getEnvAsNumber('VM_SERVICE_PORT', 5004),
  CUSTOMER_SERVICE_PORT: getEnvAsNumber('CUSTOMER_SERVICE_PORT', 5005),
  AI_SERVICE_PORT: getEnvAsNumber('AI_SERVICE_PORT', 5006),
  FRONTEND_PORT: getEnvAsNumber('FRONTEND_PORT', 5173),

  // Database
  MONGO_URI: getEnv('MONGO_URI', 'mongodb://localhost:27017/samar'),
  USE_INMEM_MONGO: getEnvAsBoolean('USE_INMEM_MONGO', true),
  REDIS_URL: getEnv('REDIS_URL', 'redis://localhost:6379'),
  USE_INMEM_REDIS: getEnvAsBoolean('USE_INMEM_REDIS', true),

  // Auth
  JWT_SECRET: getEnv('JWT_SECRET', 'dev-secret-change-in-production', true),
  JWT_EXP_SECONDS: getEnvAsNumber('JWT_EXP_SECONDS', 3600), // 1 hour
  OTP_TTL_SECONDS: getEnvAsNumber('OTP_TTL_SECONDS', 300), // 5 minutes
  OTP_MAX_ATTEMPTS: getEnvAsNumber('OTP_MAX_ATTEMPTS', 3),

  // Sample user for dev (password: "password123")
  // Generate new hash with: cd backend/services/auth-service && node scripts/generate-hash.js password123
  // This is a real hash for password "password123" - change in production!
  SAMPLE_USER_HASH: getEnv(
    'SAMPLE_USER_HASH',
    '$2b$10$P3s6yVr2OHAMTJ7YsXoa4ufzK8XsfVP72MjSqbZ.XZNy4dAN07wti'
  ),

  // reCAPTCHA
  RECAPTCHA_SECRET: getEnv('RECAPTCHA_SECRET', 'dev-secret'),
  RECAPTCHA_SITE_KEY: getEnv('RECAPTCHA_SITE_KEY', ''),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: getEnvAsNumber('RATE_LIMIT_WINDOW_MS', 60000), // 1 minute
  RATE_LIMIT_MAX_REQUESTS: getEnvAsNumber('RATE_LIMIT_MAX_REQUESTS', 100),

  // n8n
  N8N_WEBHOOK_URL: getEnv('N8N_WEBHOOK_URL', 'https://n8n.flowsystems.tn/webhook/e9d23f24-0c0d-47a7-8338-680db1a45525/chat'),

  // Environment
  NODE_ENV: getEnv('NODE_ENV', 'development'),
  LOG_LEVEL: getEnv('LOG_LEVEL', 'INFO'),
};

