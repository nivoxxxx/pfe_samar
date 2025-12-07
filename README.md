# SAMAR Platform

Web platform for Vermeg's pre-sales team - Initial Scaffold

## Overview

This is the initial scaffold for a microservices-based web platform. The architecture consists of:

- **Frontend**: React + TypeScript (existing template)
- **Backend**: Node.js microservices (plain JavaScript)
  - API Gateway (reverse proxy, rate limiting, bot blocking)
  - Auth Service (login, OTP, JWT)
  - User Service (profiles, roles)
  - Leads Service (client leads tracking)
  - VM Service (demo/test VM management)

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- (Optional) MongoDB and Redis for production, or use in-memory fallbacks

### First-Time Setup

```bash
# 1. Install dependencies
npm install

# 2. Create first admin user
npm run seed:admin

# 3. Start all services
npm run start:all

# 4. Login at http://localhost:5173
# Default credentials: admin@samar.com / Admin@123
```

📖 **See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) for common commands**  
📖 **See [ADMIN_SETUP_GUIDE.md](./ADMIN_SETUP_GUIDE.md) for complete setup instructions**

### Installation

```bash
# Install root dependencies
npm install

# Install backend dependencies (from backend directory)
cd backend
npm install

# Install each service (or use workspace install)
cd services/api-gateway && npm install && cd ../..
cd services/auth-service && npm install && cd ../..
cd services/user-service && npm install && cd ../..
cd services/leads-service && npm install && cd ../..
cd services/vm-service && npm install && cd ../..

# Install frontend dependencies
cd ../frontend
npm install
```

**Or use the automated script:**
```bash
# From root directory
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### Running the Platform

**Start all services:**
```bash
npm run start:all
```

This starts:
- API Gateway (port 5000)
- Auth Service (port 5001)
- User Service (port 5002)
- Leads Service (port 5003)
- VM Service (port 5004)
- Frontend dev server (port 5173)

**Stop all services:**
```bash
npm run stop:all
```

### Individual Service Development

Each service can be run independently:

```bash
# API Gateway
cd backend/services/api-gateway
npm run dev

# Auth Service
cd backend/services/auth-service
npm run dev

# Other services follow the same pattern
```

## Environment Configuration

### Root `.env` (Optional)

Create a `.env` file at the root with shared variables:

```env
NODE_ENV=development
LOG_LEVEL=INFO

# Use in-memory databases for local dev (no MongoDB/Redis needed)
USE_INMEM_MONGO=true
USE_INMEM_REDIS=true

# JWT Configuration
JWT_SECRET=dev-secret-change-in-production
JWT_EXP_SECONDS=3600

# OTP Configuration
OTP_TTL_SECONDS=300
OTP_MAX_ATTEMPTS=3

# Sample user password hash
# Generate with: cd backend/services/auth-service && npm install && node scripts/generate-hash.js password123
SAMPLE_USER_HASH=$2b$10$PLACEHOLDER_HASH_REPLACE_WITH_REAL_HASH_AFTER_INSTALL

# reCAPTCHA (optional for dev)
RECAPTCHA_SECRET=your-recaptcha-secret
RECAPTCHA_SITE_KEY=your-recaptcha-site-key
```

### Service-Specific `.env`

Each service has a `.env.example` file. Copy and customize:

```bash
cd backend/services/auth-service
cp .env.example .env
# Edit .env with your values
```

## Database Setup

### Option 1: In-Memory (Default for Development)

By default, services use in-memory databases:
- MongoDB: `mongodb-memory-server` (when `USE_INMEM_MONGO=true`)
- Redis: `ioredis-mock` (when `USE_INMEM_REDIS=true`)

**No installation required!** Just run `npm run start:all`.

### Option 2: Local MongoDB and Redis

If you prefer real databases:

**MongoDB:**
```bash
# macOS
brew install mongodb-community
brew services start mongodb-community

# Linux
sudo apt-get install mongodb
sudo systemctl start mongodb

# Windows: Download from https://www.mongodb.com/try/download/community
```

**Redis:**
```bash
# macOS
brew install redis
brew services start redis

# Linux
sudo apt-get install redis-server
sudo systemctl start redis

# Windows: Use WSL or download from https://redis.io/download
```

Then set in your `.env`:
```env
USE_INMEM_MONGO=false
MONGO_URI=mongodb://localhost:27017/samar

USE_INMEM_REDIS=false
REDIS_URL=redis://localhost:6379
```

## API Endpoints

### Authentication Flow

1. **Login** (POST `/v1/auth/login`)
   ```bash
   curl -X POST http://localhost:5000/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "user@example.com",
       "password": "password123",
       "recaptchaToken": "dev-token"
     }'
   ```
   Returns: `{ otpId, maskedContact }`

2. **Verify OTP** (POST `/v1/auth/verify-otp`)
   ```bash
   curl -X POST http://localhost:5000/v1/auth/verify-otp \
     -H "Content-Type: application/json" \
     -d '{
       "email": "user@example.com",
       "otp": "123456",
       "otpId": "<otpId-from-login>"
     }'
   ```
   Returns: `{ token, user }`

3. **Get Current User** (GET `/v1/users/me`)
   ```bash
   curl -X GET http://localhost:5000/v1/users/me \
     -H "Authorization: Bearer <token>"
   ```

### Other Endpoints

- `GET /v1/leads` - List leads
- `GET /v1/vms` - List VMs
- `POST /v1/vms/:id/start` - Start VM (simulated)
- `POST /v1/vms/:id/stop` - Stop VM (simulated)

See `docs/openapi.yaml` for full API documentation.

## Frontend Setup

### Environment Variables

Create `frontend/.env` (optional):
```env
VITE_API_BASE_URL=http://localhost:5000
```

### Routes

- `/sign-in` - Login page
- `/verify-otp` - OTP verification (after login)
- `/dashboard` - Protected dashboard (requires auth)

### reCAPTCHA Setup

1. Get keys from [Google reCAPTCHA](https://www.google.com/recaptcha/admin)
2. Add to `.env`:
   ```env
   RECAPTCHA_SITE_KEY=your-site-key
   ```
3. Uncomment reCAPTCHA code in `frontend/src/features/auth/Login.tsx`

## Testing

### Backend Tests

```bash
# Run all service tests
cd backend
npm test

# Run specific service tests
cd backend/services/auth-service
npm test
```

### Frontend Tests

```bash
cd frontend
npm test
```

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`) runs:
- Linting for all services
- Unit tests
- Frontend build

## Project Structure

```
.
├── backend/
│   ├── libs/
│   │   └── common/          # Shared utilities (logger, errors, validators)
│   └── services/
│       ├── api-gateway/      # Reverse proxy, rate limiting
│       ├── auth-service/     # Login, OTP, JWT
│       ├── user-service/     # User profiles
│       ├── leads-service/    # Leads management
│       └── vm-service/       # VM management
├── frontend/                 # React + TypeScript app
├── scripts/
│   ├── run-all.js           # Start all services (Node.js)
│   ├── stop-all.js          # Stop all services (Node.js)
│   ├── run-all.sh           # Start all services (POSIX)
│   └── stop-all.sh          # Stop all services (POSIX)
├── docs/
│   ├── openapi.yaml         # API documentation
│   └── postman_collection.json
└── README.md
```

## Development Workflow

1. **Start all services**: `npm run start:all`
2. **Develop a service**: Navigate to service directory, use `npm run dev` (nodemon)
3. **Test changes**: Services auto-reload on file changes
4. **Stop services**: `npm run stop:all` or Ctrl+C

## Important TODOs

### High Priority

- [ ] **Password Hash**: Generate real bcrypt hash for `SAMPLE_USER_HASH`
  ```bash
  cd backend/services/auth-service
  npm install
  node scripts/generate-hash.js password123
  # Copy the hash to your .env file
  ```

- [ ] **OTP Delivery**: Replace `services/otpSender.js` stub with real email/SMS provider
  - Options: SendGrid, Mailgun, AWS SES, Twilio

- [ ] **reCAPTCHA**: Implement real Google reCAPTCHA verification in `auth-service/src/middleware/recaptcha.js`

- [ ] **Database Integration**: Replace placeholder database calls with real MongoDB queries

- [ ] **User Roles**: Implement role-based access control (RBAC)

### Medium Priority

- [ ] **Refresh Tokens**: Implement refresh token strategy for JWT
- [ ] **Rate Limiting**: Enhance per-account rate limiting in auth-service
- [ ] **Bot Detection**: Improve bot-blocking heuristics
- [ ] **Input Validation**: Add comprehensive validation (joi/zod)
- [ ] **Error Logging**: Integrate structured logging service (Winston/Pino)
- [ ] **Health Checks**: Add dependency health checks (DB, Redis)

### Low Priority

- [ ] **Docker Support**: Add Dockerfiles and docker-compose (separate step)
- [ ] **Kubernetes**: Add K8s manifests for deployment
- [ ] **Monitoring**: Add APM and metrics collection
- [ ] **API Versioning**: Implement proper API versioning strategy

## Security Recommendations

1. **JWT Strategy**: Implement access + refresh tokens
   - Store refresh tokens in Redis/database
   - Rotate refresh tokens on use
   - Set appropriate expiration times

2. **OTP Configuration**:
   - TTL: 300-600 seconds (5-10 minutes)
   - Max attempts: 3-5 per OTP
   - Rate limit OTP generation per email

3. **Rate Limiting**:
   - Use `express-rate-limit` with Redis for production
   - Implement exponential backoff on failures
   - Per-IP and per-account limits

4. **Input Validation**:
   - Use `joi`, `zod`, or `express-validator`
   - Sanitize all user inputs
   - Validate file uploads

5. **Security Headers**:
   - `helmet` middleware (already included)
   - CORS configuration
   - Content Security Policy

## Troubleshooting

### Services won't start

1. Check if ports are already in use:
   ```bash
   # macOS/Linux
   lsof -i :5000
   
   # Windows
   netstat -ano | findstr :5000
   ```

2. Verify Node.js version: `node --version` (should be 18+)

3. Check `.pids` file exists and contains valid PIDs

### OTP not working

- Check Redis connection (or in-memory fallback)
- Verify `OTP_TTL_SECONDS` in env
- Check service logs for errors

### Frontend can't connect to API

- Verify API Gateway is running on port 5000
- Check `VITE_API_BASE_URL` in frontend `.env`
- Check CORS configuration in api-gateway

## Next Steps

1. **Generate password hash**: Update `SAMPLE_USER_HASH` with real bcrypt hash
2. **Set up OTP provider**: Integrate email/SMS service
3. **Configure reCAPTCHA**: Add real keys and implement verification
4. **Database schema**: Design and implement MongoDB collections
5. **Frontend routes**: Wire up routes in React Router
6. **Testing**: Add comprehensive unit and integration tests

## Support

For issues or questions, refer to:
- API Documentation: `docs/openapi.yaml`
- Postman Collection: `docs/postman_collection.json`
- Service READMEs: Each service may have additional docs

## License

UNLICENSED - Internal use only

