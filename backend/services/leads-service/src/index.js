import express from 'express';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { authenticateToken } from './middleware/auth.js';
import { leadsRouter } from './routes/leads.js';

const logger = createLogger('leads-service');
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
  res.json({ status: 'ok', service: 'leads-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/v1/leads', authenticateToken, leadsRouter);

// Error handler
app.use(errorHandler);

const PORT = env.LEADS_SERVICE_PORT;

app.listen(PORT, () => {
  logger.info(`Leads service listening on port ${PORT}`);
});

