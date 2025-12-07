import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { authenticateToken } from './middleware/auth.js';
import { vmRouter } from './routes/vms.js';
import { initDatabase, closeDatabase } from './db/index.js';

const logger = createLogger('vm-service');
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
  res.json({ status: 'ok', service: 'vm-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/vms', authenticateToken, vmRouter);

// Error handler
app.use(errorHandler);

const PORT = env.VM_SERVICE_PORT;

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      logger.info(`VM service listening on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start VM service', { error: error.message });
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing database connection');
  await closeDatabase();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing database connection');
  await closeDatabase();
  process.exit(0);
});

startServer();

