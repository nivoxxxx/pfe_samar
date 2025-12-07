import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { authenticateToken } from './middleware/auth.js';
import { userRouter } from './routes/users.js';
import { initDatabase } from './db/index.js';

const logger = createLogger('user-service');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  req.logger = logger;
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'user-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/users', authenticateToken, userRouter);

// Error handler
app.use(errorHandler);

const PORT = env.USER_SERVICE_PORT;

// Initialize database and start server
async function start() {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      logger.info(`User service listening on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start user service', { error: error.message });
    process.exit(1);
  }
}

start();

