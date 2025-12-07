import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { authenticateToken } from './middleware/auth.js';
import { aiRouter } from './routes/ai.js';
import { initRedis } from './db/redis.js';
import { initDatabase } from './db/index.js';

const logger = createLogger('ai-service');
const app = express();

// Initialize Database
initDatabase().catch((error) => {
  logger.error('Failed to initialize Database', { error: error.message });
  // Continue without DB (will use fallback)
});

// Initialize Redis
initRedis().catch((error) => {
  logger.error('Failed to initialize Redis', { error: error.message });
  // Continue without Redis (will use in-memory fallback)
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  req.logger = logger;
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ai-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/ai', authenticateToken, aiRouter);

// Error handler
app.use(errorHandler);

const PORT = env.AI_SERVICE_PORT;

app.listen(PORT, () => {
  logger.info(`AI service listening on port ${PORT}`);
});

