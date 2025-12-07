import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import cors from 'cors';
import helmet from 'helmet';
import { createLogger, errorHandler, env } from '../../../libs/common/index.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { botBlocking } from './middleware/botBlocking.js';
import { requestLogger } from './middleware/requestLogger.js';

const logger = createLogger('api-gateway');
const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || `http://localhost:${env.FRONTEND_PORT}`,
  credentials: true,
}));

// Body parsing - only for non-proxied routes
// For proxied routes, we'll handle body parsing in the proxy middleware
const bodyParser = express.json();
const urlEncodedParser = express.urlencoded({ extended: true });

// Apply body parsing conditionally
app.use((req, res, next) => {
  // Skip body parsing for proxied routes - let the proxy handle it
  if (req.path.startsWith('/v1/auth') || 
      req.path.startsWith('/v1/users') || 
      req.path.startsWith('/v1/leads') || 
      req.path.startsWith('/v1/vms') ||
      req.path.startsWith('/v1/customers') ||
      req.path.startsWith('/v1/ai')) {
    return next();
  }
  bodyParser(req, res, next);
});

app.use((req, res, next) => {
  // Skip body parsing for proxied routes
  if (req.path.startsWith('/v1/auth') || 
      req.path.startsWith('/v1/users') || 
      req.path.startsWith('/v1/leads') || 
      req.path.startsWith('/v1/vms') ||
      req.path.startsWith('/v1/customers') ||
      req.path.startsWith('/v1/ai')) {
    return next();
  }
  urlEncodedParser(req, res, next);
});

// Request logging
app.use(requestLogger(logger));

// Global rate limiting
app.use(rateLimiter(logger));

// Bot blocking
app.use(botBlocking(logger));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() });
});

// Service routing
const services = {
  auth: `http://localhost:${env.AUTH_SERVICE_PORT}`,
  user: `http://localhost:${env.USER_SERVICE_PORT}`,
  leads: `http://localhost:${env.LEADS_SERVICE_PORT}`,
  vm: `http://localhost:${env.VM_SERVICE_PORT}`,
  customer: `http://localhost:${env.CUSTOMER_SERVICE_PORT}`,
  ai: `http://localhost:${env.AI_SERVICE_PORT}`,
};

// Proxy configuration
const proxyOptions = {
  changeOrigin: true,
  logLevel: 'debug',
  onProxyReq: (proxyReq, req) => {
    logger.debug(`Proxying ${req.method} ${req.path} to ${proxyReq.path}`);
  },
  onError: (err, req, res) => {
    logger.error('Proxy error', { error: err.message, path: req.path, code: err.code });
    // Don't send response if headers already sent
    if (!res.headersSent) {
      res.status(502).json({ error: { code: 'PROXY_ERROR', message: 'Service unavailable' } });
    }
  },
};

// Route proxies
app.use('/v1/auth', createProxyMiddleware({ target: services.auth, ...proxyOptions }));
app.use('/v1/users', createProxyMiddleware({ target: services.user, ...proxyOptions }));
app.use('/v1/leads', createProxyMiddleware({ target: services.leads, ...proxyOptions }));
app.use('/v1/vms', createProxyMiddleware({ target: services.vm, ...proxyOptions }));
app.use('/v1/customers', createProxyMiddleware({ target: services.customer, ...proxyOptions }));
app.use('/v1/ai', createProxyMiddleware({ target: services.ai, ...proxyOptions }));

// Error handler
app.use(errorHandler);

const PORT = env.API_GATEWAY_PORT;

app.listen(PORT, () => {
  logger.info(`API Gateway listening on port ${PORT}`);
  logger.info('Service routes:', {
    '/v1/auth': services.auth,
    '/v1/users': services.user,
    '/v1/leads': services.leads,
    '/v1/vms': services.vm,
    '/v1/customers': services.customer,
    '/v1/ai': services.ai,
  });
});

