import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { loginRouter } from './routes/login.js';
import { otpRouter } from './routes/otp.js';
import { logoutRouter } from './routes/logout.js';
import { initDatabase } from './db/index.js';
import { initRedis } from './db/redis.js';

const logger = createLogger('auth-service');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add logger to request object
app.use((req, res, next) => {
  req.logger = logger;
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/auth/login', loginRouter);
app.use('/v1/auth/verify-otp', otpRouter);
app.use('/v1/auth/logout', logoutRouter);

// Error handler
app.use(errorHandler);

const PORT = env.AUTH_SERVICE_PORT;

// Initialize services
async function start() {
  try {
    await initDatabase();
    await initRedis();
    
    app.listen(PORT, () => {
      logger.info(`Auth service listening on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start auth service', { error: error.message });
    process.exit(1);
  }
}

start();

