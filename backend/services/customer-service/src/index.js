import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { authenticateToken } from './middleware/auth.js';
import { customersRouter } from './routes/customers.js';
import { initDatabase } from './db/index.js';

const logger = createLogger('customer-service');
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
  res.json({ status: 'ok', service: 'customer-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/customers', authenticateToken, customersRouter);

// Error handler
app.use(errorHandler);

const PORT = env.CUSTOMER_SERVICE_PORT;

// Initialize services
async function start() {
  try {
    await initDatabase();
    
    app.listen(PORT, () => {
      logger.info(`Customer service listening on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start customer service', { error: error.message });
    process.exit(1);
  }
}

start();

