# Quick Fix Guide

## Issue: ioredis-mock version error

**Fixed!** Updated package.json files to use `ioredis-mock@^8.13.1` (latest available version).

## Installation Steps

### 1. Install Root Dependencies
```bash
cd C:\Users\firas\SAMAR
npm install
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Each Service
```bash
# API Gateway
cd services/api-gateway
npm install
cd ../..

# Auth Service
cd services/auth-service
npm install
cd ../..

# User Service
cd services/user-service
npm install
cd ../..

# Leads Service
cd services/leads-service
npm install
cd ../..

# VM Service
cd services/vm-service
npm install
cd ../..
```

### 4. Install Frontend Dependencies
```bash
cd ../../frontend
npm install
```

## Generate Password Hash

After installing auth-service dependencies:

```bash
cd backend/services/auth-service
node scripts/generate-hash.js password123
```

**Note:** A default hash is already set in the code for password "password123" for testing. You can generate a new one if needed.

This will output a hash like:
```
✅ Password hash generated:
Password: password123
Hash: $2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

📝 Add this to your .env file:
SAMPLE_USER_HASH=$2b$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Copy the hash and add it to:
- `backend/services/auth-service/.env` (if using service-specific env)
- Or root `.env` file

## Verify Installation

Test that everything is installed:

```bash
# From root directory
cd backend/services/auth-service
node -e "console.log('bcrypt:', require('bcrypt') ? 'OK' : 'MISSING')"
node -e "console.log('ioredis-mock:', require('ioredis-mock') ? 'OK' : 'MISSING')"
```

## Start Services

Once all dependencies are installed:

```bash
# From root directory
npm run start:all
```

This will start all services. Check the console output for any errors.

