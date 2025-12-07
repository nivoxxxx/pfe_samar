# Environment Configuration Guide

This document explains how to configure environment variables for the SAMAR platform backend services.

## Configuration File

All environment variables are stored in `backend/.env`. This file is loaded automatically by all services using the `dotenv` package.

## Setup Instructions

1. **Copy the example file:**
   ```bash
   cd backend
   cp .env.example .env
   ```

2. **Edit the `.env` file** with your configuration:
   ```bash
   # Use your favorite editor
   code .env  # VS Code
   nano .env  # Linux/Mac
   notepad .env  # Windows
   ```

## Configuration Sections

### Service Ports
```env
API_GATEWAY_PORT=5000
AUTH_SERVICE_PORT=5001
USER_SERVICE_PORT=5002
LEADS_SERVICE_PORT=5003
VM_SERVICE_PORT=5004
FRONTEND_PORT=5173
```

### Database Configuration

#### MongoDB
```env
# Use in-memory MongoDB (for development/testing)
USE_INMEM_MONGO=true

# Or use external MongoDB
USE_INMEM_MONGO=false
MONGO_URI=mongodb://localhost:27017/samar

# For MongoDB Atlas:
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/samar?retryWrites=true&w=majority
```

#### Redis
```env
# Use in-memory Redis (for development/testing)
USE_INMEM_REDIS=true

# Or use external Redis
USE_INMEM_REDIS=false
REDIS_URL=redis://localhost:6379

# For Redis Cloud:
REDIS_URL=redis://<username>:<password>@<host>:<port>
```

### Authentication & Security

```env
# JWT Secret - IMPORTANT: Change this in production!
JWT_SECRET=your-secret-key-min-32-characters-long
JWT_EXP_SECONDS=3600  # Token expiration (1 hour)

# OTP Configuration
OTP_TTL_SECONDS=300      # OTP valid for 5 minutes
OTP_MAX_ATTEMPTS=3       # Maximum verification attempts
```

### Sample User Credentials

For development, you can set a sample user:

```env
# Generate hash using:
# cd backend/services/auth-service && node scripts/generate-hash.js <your-password>
SAMPLE_USER_HASH=<bcrypt-hash>
```

Example:
```bash
cd backend/services/auth-service
node scripts/generate-hash.js mypassword123
# Copy the output hash to SAMPLE_USER_HASH in .env
```

### reCAPTCHA (Optional)

```env
RECAPTCHA_SECRET=your-recaptcha-secret-key
RECAPTCHA_SITE_KEY=your-recaptcha-site-key
```

### Rate Limiting

```env
RATE_LIMIT_WINDOW_MS=60000      # 1 minute window
RATE_LIMIT_MAX_REQUESTS=100     # Max 100 requests per window
```

### Environment & Logging

```env
NODE_ENV=development  # or 'production'
LOG_LEVEL=INFO       # Options: ERROR, WARN, INFO, DEBUG
```

### Frontend Configuration

```env
FRONTEND_URL=http://localhost:5173
```

## Environment-Specific Configurations

### Development
- Use in-memory databases for quick setup
- Detailed logging (LOG_LEVEL=DEBUG)
- Relaxed security settings

```env
NODE_ENV=development
USE_INMEM_MONGO=true
USE_INMEM_REDIS=true
LOG_LEVEL=DEBUG
```

### Production
- Use external databases with proper credentials
- Secure JWT secret (min 32 characters)
- Production-grade security settings
- Error-level logging only

```env
NODE_ENV=production
USE_INMEM_MONGO=false
USE_INMEM_REDIS=false
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/samar
REDIS_URL=redis://<user>:<pass>@<host>:<port>
JWT_SECRET=<long-random-secure-string>
LOG_LEVEL=ERROR
```

## Security Best Practices

1. **Never commit `.env` to version control** - It's already in `.gitignore`
2. **Use strong JWT secrets** - Minimum 32 characters, random string
3. **Rotate credentials regularly** - Especially in production
4. **Use environment-specific files** - `.env.development`, `.env.production`
5. **Restrict database access** - Use IP whitelisting for cloud databases
6. **Enable SSL/TLS** - For production database connections

## Testing Configuration

To verify your configuration is loaded correctly:

```bash
# From the root directory
npm run start:all
```

Check the logs to see which database mode is active:
- `[INFO] [auth-service:db] Using in-memory MongoDB` (in-memory)
- `[INFO] [auth-service:db] Connecting to MongoDB` (external)

## Troubleshooting

### Services can't find .env file
- Make sure `.env` is in the `backend/` directory
- Check file permissions
- Verify the file is named exactly `.env` (not `.env.txt`)

### MongoDB connection fails
- Verify MONGO_URI is correct
- Check network connectivity
- For MongoDB Atlas: Ensure IP whitelist is configured
- Test connection using MongoDB Compass

### Redis connection fails
- Verify REDIS_URL is correct
- Check if Redis is running: `redis-cli ping`
- For Redis Cloud: Verify credentials and host

### Environment variables not loading
- Ensure `dotenv` is installed: `npm install dotenv`
- Check the path in `backend/libs/common/env.js`
- Verify no syntax errors in `.env` file

## Additional Resources

- [MongoDB Connection Strings](https://docs.mongodb.com/manual/reference/connection-string/)
- [Redis Configuration](https://redis.io/docs/manual/config/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [dotenv Documentation](https://github.com/motdotla/dotenv)

