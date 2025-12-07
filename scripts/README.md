# SAMAR Platform Scripts

This directory contains utility scripts for managing the SAMAR platform.

## Table of Contents

- [Service Management](#service-management)
- [Admin User Management](#admin-user-management)
- [Password Management](#password-management)

## Service Management

### Start All Services

Start all backend services and the frontend application:

```bash
npm run start:all
```

This will start:
- API Gateway (port 5000)
- Auth Service (port 5001)
- User Service (port 5002)
- Leads Service (port 5003)
- VM Service (port 5004)
- Frontend (port 5173)

### Stop All Services

Stop all running services:

```bash
npm run stop:all
```

This gracefully shuts down all services and cleans up PID files.

## Admin User Management

### Seed First Admin User

Create the first admin user in the database:

```bash
# Using default credentials
npm run seed:admin

# With custom credentials
npm run seed:admin admin@example.com MySecurePassword "Admin Name"
```

**Default Credentials:**
- Email: `admin@samar.com`
- Password: `Admin@123`
- Name: `System Administrator`

**Admin Permissions:**
The seeded admin user will have:
- All roles: `admin`, `pre-sales`, `sales`, `vm-manager`
- Full permissions to manage users, roles, leads, VMs, analytics, and settings
- Email verified status
- Active account status

**Output Example:**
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
```

**Important Notes:**
1. **Save credentials securely** - The password is displayed only once
2. **Change password after first login** - For security best practices
3. **Existing admin check** - Script will not overwrite existing admin users
4. **Database indexes** - Automatically creates necessary indexes for optimal performance

### List Users

View all users in the database:

```bash
# List all users
npm run list:users

# Filter by role
npm run list:users -- --role=admin

# Filter by status
npm run list:users -- --status=active

# Combine filters
npm run list:users -- --role=admin --status=active
```

**Output Example:**
```
👥 Listing Users...

🔌 Connecting to MongoDB...
✅ Connected to MongoDB

📊 Found 2 user(s)

══════════════════════════════════════════════════════════════════════

1. System Administrator
   ──────────────────────────────────────────────────
   ID:            674b2e1a8f3c4d5e6f7a8b9c
   Email:         admin@samar.com
   Status:        active
   Roles:         admin, pre-sales, sales, vm-manager
   Email Verified: ✓
   Created:       2025-12-07 14:30:00
   Created By:    system
   Last Login:    2025-12-07 15:00:00
   Login Count:   5
   Failed Logins: 0
   Department:    Administration
   Job Title:     System Administrator
   Permissions:   Manage Users, Manage Roles, Manage Leads, Manage VMs, View Analytics, Manage Settings

══════════════════════════════════════════════════════════════════════

📈 Statistics:
   Total:      2
   Active:     2
   Inactive:   0
   Suspended:  0
   Admins:     1
```

### Reset Admin Password

Reset the password for an existing admin user:

```bash
npm run reset:admin admin@samar.com NewSecurePassword
```

**Features:**
- Updates password for any user by email
- Resets failed login attempts counter
- Updates last password change timestamp
- Validates password strength (minimum 8 characters)

**Output Example:**
```
🔐 Resetting admin password...

🔌 Connecting to MongoDB...
✅ Connected to MongoDB

👤 Found user: System Administrator
   Email: admin@samar.com
   Roles: admin, pre-sales, sales, vm-manager

✅ Password updated successfully!

📋 New Credentials:
   ─────────────────────────────────────
   Email: admin@samar.com
   Password: NewSecurePassword
   Updated: 2025-12-07T15:00:00.000Z
   ─────────────────────────────────────
```

## Password Management

### Generate Password Hash

Generate a bcrypt hash for any password (useful for manual database operations):

```bash
npm run generate:hash MyPassword123
```

**Output:**
```
Password hash generated:
Password: MyPassword123
Hash: $2b$10$abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGH

Add this to your .env file:
SAMPLE_USER_HASH=$2b$10$abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGH
```

## User Schema

The seed script creates users with the following schema:

```javascript
{
  _id: ObjectId,
  email: String (unique, lowercase, trimmed),
  passwordHash: String (bcrypt hash),
  name: String,
  roles: Array<String>, // e.g., ['admin', 'pre-sales']
  status: String, // 'active', 'inactive', 'suspended'
  emailVerified: Boolean,
  createdAt: Date,
  updatedAt: Date,
  createdBy: String, // 'system' for seeded users
  
  metadata: {
    lastLogin: Date,
    loginCount: Number,
    failedLoginAttempts: Number,
    lastPasswordChange: Date,
    passwordExpiresAt: Date // null means never expires
  },
  
  permissions: {
    canManageUsers: Boolean,
    canManageRoles: Boolean,
    canManageLeads: Boolean,
    canManageVMs: Boolean,
    canViewAnalytics: Boolean,
    canManageSettings: Boolean
  },
  
  profile: {
    phone: String,
    department: String,
    jobTitle: String,
    timezone: String,
    language: String
  }
}
```

## Database Indexes

The seed script automatically creates the following indexes:

1. **Unique index on email** - Prevents duplicate accounts
2. **Index on roles** - Optimizes role-based queries
3. **Index on status** - Efficient filtering of active/inactive users
4. **Compound index on (email, status)** - Optimizes common login queries

## Troubleshooting

### Admin already exists

**Error:**
```
⚠️  Admin user already exists!
```

**Solution:**
Either use a different email or delete the existing user:
```bash
# Using MongoDB shell
mongosh
use samar
db.users.deleteOne({ email: "admin@samar.com" })
```

Or use the reset password script:
```bash
npm run reset:admin admin@samar.com NewPassword
```

### MongoDB connection failed

**Error:**
```
❌ MongoDB connection error
```

**Solutions:**
1. **Check if MongoDB is running:**
   ```bash
   # Local MongoDB
   mongod --version
   
   # Check connection
   mongosh --eval "db.runCommand({ ping: 1 })"
   ```

2. **Verify .env configuration:**
   ```bash
   cd backend
   cat .env | grep MONGO
   ```
   
   Should show:
   ```
   MONGO_URI=mongodb://localhost:27017
   USE_INMEM_MONGO=false
   ```

3. **For MongoDB Atlas:**
   - Check IP whitelist
   - Verify credentials
   - Test connection with MongoDB Compass

### Using in-memory MongoDB

**Warning:**
```
⚠️  Warning: Using in-memory database. Data will be lost when server stops!
```

**Explanation:**
When `USE_INMEM_MONGO=true` in your `.env`, the database is in-memory only. All seeded data will be lost when services restart.

**To persist data:**
1. Set up a real MongoDB instance (local or Atlas)
2. Update `.env`:
   ```env
   USE_INMEM_MONGO=false
   MONGO_URI=mongodb://localhost:27017
   ```
3. Re-run the seed script

### Password too short

**Error:**
```
❌ Password must be at least 8 characters long
```

**Solution:**
Use a password with at least 8 characters:
```bash
npm run seed:admin admin@example.com MySecure123 "Admin"
```

### Dependencies not installed

**Error:**
```
Cannot find module 'bcrypt'
Cannot find module 'mongodb'
```

**Solution:**
Install dependencies:
```bash
npm install
cd backend && npm install
cd services/auth-service && npm install
```

## Security Best Practices

1. **Change default password immediately** after seeding
2. **Use strong passwords** - Minimum 8 characters, mix of letters, numbers, and symbols
3. **Enable 2FA/OTP** for admin accounts in production
4. **Rotate passwords regularly** - Use the reset password script
5. **Audit admin actions** - Monitor admin user activity
6. **Limit admin accounts** - Create only necessary admin users
7. **Use role-based access** - Don't give all users admin privileges
8. **Secure environment variables** - Never commit `.env` files
9. **Use external database in production** - Not in-memory MongoDB
10. **Enable SSL/TLS** for database connections in production

## Next Steps After Seeding

1. **Start the services:**
   ```bash
   npm run start:all
   ```

2. **Update auth-service** to use database authentication:
   - Modify `backend/services/auth-service/src/services/password.js`
   - Query users collection instead of using `SAMPLE_USER_HASH`

3. **Test login:**
   - Navigate to http://localhost:5173
   - Login with seeded credentials
   - Verify admin permissions

4. **Configure user service:**
   - Update user-service to fetch real user data from database
   - Implement user management endpoints

5. **Set up monitoring:**
   - Track failed login attempts
   - Monitor admin actions
   - Set up alerts for suspicious activity

## Related Documentation

- [Environment Setup](../backend/ENV_SETUP.md)
- [Backend Services](../backend/README.md)
- [API Documentation](../docs/openapi.yaml)

## Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review environment configuration in `backend/ENV_SETUP.md`
3. Check service logs when running `npm run start:all`
4. Verify database connectivity with MongoDB Compass

