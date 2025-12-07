# Admin User Setup Guide

This guide explains how to set up and manage admin users in the SAMAR platform.

## Quick Start

### 1. Install Dependencies

First, make sure all dependencies are installed:

```bash
npm install
cd backend && npm install
cd services/auth-service && npm install
cd ../user-service && npm install
```

Or use the convenience script:

```bash
npm run install:all
```

### 2. Configure Database

Edit `backend/.env` to configure your MongoDB connection:

**For Development (In-Memory Database):**
```env
USE_INMEM_MONGO=true
```

**For Production (External Database):**
```env
USE_INMEM_MONGO=false
MONGO_URI=mongodb://localhost:27017
# Or for MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/samar
```

### 3. Seed the First Admin User

Create the first admin user using default credentials:

```bash
npm run seed:admin
```

Or with custom credentials:

```bash
npm run seed:admin admin@yourcompany.com SecurePassword123 "Admin Name"
```

**Expected Output:**
```
🌱 Starting admin user seeding...

🔌 Connecting to MongoDB...
✅ Connected to MongoDB

📑 Creating indexes...
✅ Created unique index on email
✅ Created index on roles
✅ Created index on status
✅ Created compound index on email and status

👤 Creating admin user...
✅ Admin user created successfully!

📋 Admin Details:
   ─────────────────────────────────────
   ID: 674b2e1a8f3c4d5e6f7a8b9c
   Email: admin@samar.com
   Name: System Administrator
   Password: Admin@123
   Roles: admin, pre-sales, sales, vm-manager
   Status: active
   Created: 2025-12-07T14:30:00.000Z
   ─────────────────────────────────────

🔐 Important:
   1. Save these credentials securely
   2. Change the password after first login
   3. Delete this output from terminal history

🚀 Next Steps:
   1. Start the services: npm run start:all
   2. Login at: http://localhost:5173
   3. Use the credentials above
```

### 4. Start the Platform

```bash
npm run start:all
```

This will start all services:
- API Gateway (http://localhost:5000)
- Auth Service (port 5001)
- User Service (port 5002)
- Leads Service (port 5003)
- VM Service (port 5004)
- Frontend (http://localhost:5173)

### 5. Login

1. Navigate to http://localhost:5173
2. Enter the admin email and password
3. Complete OTP verification (check console logs for OTP in development)
4. You should now be logged in as admin!

## User Management Commands

### List Users

View all users in the database:

```bash
npm run list:users
```

Filter by role or status:

```bash
npm run list:users -- --role=admin
npm run list:users -- --status=active
npm run list:users -- --role=admin --status=active
```

### Reset Password

Reset a user's password:

```bash
npm run reset:admin user@example.com NewPassword123
```

### Generate Password Hash

Generate a bcrypt hash for manual database operations:

```bash
npm run generate:hash MyPassword123
```

## Understanding the Admin User

### Default Admin Credentials

When you run `npm run seed:admin` without arguments:

- **Email:** admin@samar.com
- **Password:** Admin@123
- **Name:** System Administrator

### Admin Roles

The seeded admin user has all available roles:

- `admin` - Full system administration
- `pre-sales` - Pre-sales team access
- `sales` - Sales team access
- `vm-manager` - Virtual machine management

### Admin Permissions

The admin user has the following permissions:

- ✅ Manage Users
- ✅ Manage Roles
- ✅ Manage Leads
- ✅ Manage VMs
- ✅ View Analytics
- ✅ Manage Settings

### User Profile

The admin profile includes:

- Department: Administration
- Job Title: System Administrator
- Timezone: UTC
- Language: en
- Email Verified: Yes
- Status: Active

## Database Schema

The admin user is stored in the `users` collection with the following structure:

```javascript
{
  _id: ObjectId("..."),
  email: "admin@samar.com",
  passwordHash: "$2b$10$...", // bcrypt hash
  name: "System Administrator",
  roles: ["admin", "pre-sales", "sales", "vm-manager"],
  status: "active",
  emailVerified: true,
  createdAt: ISODate("2025-12-07T14:30:00.000Z"),
  updatedAt: ISODate("2025-12-07T14:30:00.000Z"),
  createdBy: "system",
  
  metadata: {
    lastLogin: null,
    loginCount: 0,
    failedLoginAttempts: 0,
    lastPasswordChange: ISODate("2025-12-07T14:30:00.000Z"),
    passwordExpiresAt: null
  },
  
  permissions: {
    canManageUsers: true,
    canManageRoles: true,
    canManageLeads: true,
    canManageVMs: true,
    canViewAnalytics: true,
    canManageSettings: true
  },
  
  profile: {
    phone: null,
    department: "Administration",
    jobTitle: "System Administrator",
    timezone: "UTC",
    language: "en"
  }
}
```

## Authentication Flow

### How Login Works Now

1. **User enters email and password** at the login page
2. **Auth service checks database** for the user
   - Queries `users` collection by email
   - Verifies password against stored bcrypt hash
   - Updates login metadata (last login, login count)
   - Tracks failed login attempts
3. **OTP is generated and sent** (logged to console in development)
4. **User enters OTP**
5. **JWT token is generated** with user's roles from database
6. **User is authenticated** and can access protected routes

### Security Features

- **Password Hashing:** All passwords are hashed with bcrypt (10 salt rounds)
- **Failed Login Tracking:** System tracks failed login attempts
- **Auto-Suspension:** After 10 failed attempts, account is suspended
- **Email Verification:** Admin accounts are pre-verified
- **Role-Based Access:** JWT includes user roles for authorization
- **Session Management:** JWT tokens with configurable expiration

## Common Tasks

### Change Admin Password

After first login, change the admin password:

```bash
npm run reset:admin admin@samar.com NewSecurePassword123
```

### Create Additional Admin Users

You can create multiple admin users:

```bash
npm run seed:admin admin2@samar.com Password123 "Second Admin"
```

### Check User Status

List all users to see their status:

```bash
npm run list:users
```

### Unsuspend a User

If a user gets suspended due to failed login attempts, you can manually update their status in MongoDB:

```javascript
// Using MongoDB shell
use samar
db.users.updateOne(
  { email: "user@example.com" },
  {
    $set: {
      status: "active",
      "metadata.failedLoginAttempts": 0,
      "metadata.suspendedAt": null,
      "metadata.suspendedReason": null
    }
  }
)
```

Or reset their password (which also resets failed attempts):

```bash
npm run reset:admin user@example.com NewPassword123
```

## Troubleshooting

### "Admin user already exists"

**Problem:** Running the seed script when an admin already exists.

**Solution:**
- The script won't overwrite existing users
- Use `npm run reset:admin` to change the password instead
- Or use a different email address

### "Database not initialized"

**Problem:** Database connection failed.

**Solution:**
1. Check if MongoDB is running (if using external MongoDB)
2. Verify `MONGO_URI` in `backend/.env`
3. For in-memory mode, set `USE_INMEM_MONGO=true`

### "Cannot find module 'mongodb'"

**Problem:** Dependencies not installed.

**Solution:**
```bash
npm install
cd backend && npm install
cd services/auth-service && npm install
cd services/user-service && npm install
```

### Login fails with correct password

**Problem:** User might be suspended or database not connected.

**Solution:**
1. Check user status: `npm run list:users`
2. Check auth-service logs for errors
3. Verify database connection in logs
4. Try resetting password: `npm run reset:admin user@email.com NewPass123`

### OTP not working

**Problem:** OTP verification fails.

**Solution:**
1. Check console logs for the OTP (in development)
2. Make sure you're using the correct `otpId`
3. OTP expires after 5 minutes
4. Try logging in again to generate a new OTP

### In-memory database loses data

**Problem:** All users disappear when services restart.

**Solution:**
- In-memory MongoDB is not persistent
- Set `USE_INMEM_MONGO=false` in `backend/.env`
- Configure a real MongoDB instance or MongoDB Atlas
- Re-run the seed script

## Production Deployment

### Before Going to Production

1. **Use External Database:**
   ```env
   USE_INMEM_MONGO=false
   MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/samar
   ```

2. **Strong JWT Secret:**
   ```env
   JWT_SECRET=use-a-very-long-random-string-at-least-32-characters
   ```

3. **Secure Admin Password:**
   ```bash
   npm run seed:admin admin@company.com VerySecurePassword123! "Admin"
   ```

4. **Enable SSL/TLS:**
   - Use `mongodb+srv://` protocol for MongoDB Atlas
   - Enable SSL in MongoDB connection options

5. **Configure Rate Limiting:**
   ```env
   RATE_LIMIT_WINDOW_MS=60000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

6. **Set Production Environment:**
   ```env
   NODE_ENV=production
   LOG_LEVEL=ERROR
   ```

### Production Security Checklist

- [ ] External MongoDB with authentication
- [ ] Strong JWT secret (32+ characters)
- [ ] Secure admin passwords
- [ ] SSL/TLS enabled
- [ ] Rate limiting configured
- [ ] Environment set to production
- [ ] Firewall rules configured
- [ ] IP whitelist for MongoDB
- [ ] Regular password rotation policy
- [ ] Monitor failed login attempts
- [ ] Set up alerts for suspicious activity
- [ ] Regular database backups
- [ ] Enable audit logging

## Advanced Usage

### Manual Database Operations

Connect to MongoDB and manage users manually:

```javascript
// Using MongoDB shell
mongosh

use samar

// Find all admin users
db.users.find({ roles: "admin" })

// Find users by email
db.users.findOne({ email: "admin@samar.com" })

// Update user roles
db.users.updateOne(
  { email: "user@example.com" },
  { $set: { roles: ["admin", "pre-sales"] } }
)

// Delete a user
db.users.deleteOne({ email: "user@example.com" })
```

### Custom User Scripts

You can create custom scripts using the same pattern as the seed scripts. See `scripts/seed-admin.js` for reference.

Example - Create a regular user (not admin):

```javascript
const user = {
  email: "user@example.com",
  passwordHash: await bcrypt.hash("password", 10),
  name: "Regular User",
  roles: ["pre-sales"],
  status: "active",
  // ... other fields
};

await db.collection('users').insertOne(user);
```

## Next Steps

1. **Customize Roles:** Modify the roles array in `scripts/seed-admin.js`
2. **Add More Permissions:** Extend the permissions object
3. **Create User Management UI:** Build admin panel for user management
4. **Implement Password Reset:** Add forgot password flow
5. **Add 2FA:** Implement two-factor authentication
6. **Set Up Monitoring:** Track login attempts and failures
7. **Configure Alerts:** Set up alerts for security events

## Related Documentation

- [Scripts README](./scripts/README.md) - Detailed script documentation
- [Environment Setup](./backend/ENV_SETUP.md) - Environment configuration
- [API Documentation](./docs/openapi.yaml) - API endpoints

## Support

For issues or questions:
1. Check this guide and the troubleshooting section
2. Review the [Scripts README](./scripts/README.md)
3. Check service logs when running `npm run start:all`
4. Verify database connectivity

---

**Happy Coding! 🚀**

