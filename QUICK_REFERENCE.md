# SAMAR Admin Management - Quick Reference

## 🚀 Quick Start

```bash
# 1. Seed admin user (if not exists)
npm run seed:admin

# 2. Start all services
npm run start:all

# 3. Login at http://localhost:5173
# Email: admin@samar.com
# Password: Admin@123
```

## 📋 Essential Commands

### User Management

```bash
# List all users
npm run list:users

# Filter by role
npm run list:users -- --role=admin

# Filter by status  
npm run list:users -- --status=active

# Reset user password
npm run reset:admin <email> <new-password>

# Example: Reset admin password
npm run reset:admin admin@samar.com NewPassword123
```

### Service Management

```bash
# Start all services
npm run start:all

# Stop all services
npm run stop:all

# Install all dependencies
npm run install:all
```

### Admin Creation

```bash
# Create admin with default credentials
npm run seed:admin

# Create admin with custom credentials
npm run seed:admin admin@company.com SecurePass123 "Admin Name"
```

### Utilities

```bash
# Generate password hash
npm run generate:hash MyPassword123
```

## 🔐 Default Admin Credentials

- **Email:** `admin@samar.com`
- **Password:** `Admin@123`
- **Roles:** admin, pre-sales, sales, vm-manager

⚠️ **Change password after first login!**

## 🌐 Service URLs

- **Frontend:** http://localhost:5173
- **API Gateway:** http://localhost:5000
- **Auth Service:** http://localhost:5001
- **User Service:** http://localhost:5002
- **Leads Service:** http://localhost:5003
- **VM Service:** http://localhost:5004

## 📊 Current Status

Your database already has 1 admin user:
- ✅ Email: admin@samar.com
- ✅ Status: Active
- ✅ All permissions enabled
- ✅ Created: 2025-12-07 14:28:54

## 🔧 Common Tasks

### Change Admin Password
```bash
npm run reset:admin admin@samar.com NewSecurePass123
```

### Create Additional Admin
```bash
npm run seed:admin admin2@samar.com Password123 "Second Admin"
```

### Check User Status
```bash
npm run list:users
```

### Login Flow
1. Go to http://localhost:5173
2. Enter email and password
3. Enter OTP (check console logs in dev mode)
4. You're in! 🎉

## 📖 Documentation

- **Complete Setup Guide:** [ADMIN_SETUP_GUIDE.md](./ADMIN_SETUP_GUIDE.md)
- **Implementation Details:** [ADMIN_SEEDING_SUMMARY.md](./ADMIN_SEEDING_SUMMARY.md)
- **Scripts Documentation:** [scripts/README.md](./scripts/README.md)
- **Environment Setup:** [backend/ENV_SETUP.md](./backend/ENV_SETUP.md)

## ⚡ Troubleshooting

### Admin already exists
```bash
# Either reset password or use different email
npm run reset:admin admin@samar.com NewPassword
# OR
npm run seed:admin different@email.com Password123 "New Admin"
```

### Login fails
```bash
# 1. Check user status
npm run list:users

# 2. Reset password
npm run reset:admin user@email.com NewPassword

# 3. Check if services are running
npm run start:all
```

### Database connection issues
- Check `backend/.env` for `MONGO_URI`
- Verify MongoDB is running
- Check network connectivity

## 🎯 Next Steps

1. ✅ Admin user created
2. ✅ Services configured
3. ⏭️ Start services: `npm run start:all`
4. ⏭️ Test login at http://localhost:5173
5. ⏭️ Change default password
6. ⏭️ Create additional users as needed

---

**Need Help?** Check [ADMIN_SETUP_GUIDE.md](./ADMIN_SETUP_GUIDE.md) for detailed instructions.

