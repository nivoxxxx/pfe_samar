import express from 'express';
import { asyncHandler, NotFoundError } from '../../../libs/common/error.js';
import { getDb } from '../db/index.js';

const router = express.Router();

/**
 * GET /v1/users/me
 * Get current user profile
 */
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const email = req.user.sub;

    // Fetch user from database
    const db = getDb();
    const user = await db.collection('users').findOne({ 
      email: email.toLowerCase() 
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Remove sensitive fields
    const { passwordHash, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        roles: user.roles,
        status: user.status,
        emailVerified: user.emailVerified,
        profile: user.profile,
        permissions: user.permissions,
        createdAt: user.createdAt,
        metadata: {
          lastLogin: user.metadata?.lastLogin,
          loginCount: user.metadata?.loginCount,
        },
      },
    });
  })
);

/**
 * GET /v1/users/admins
 * Get all admin users (admin only)
 * NOTE: This must come before /:id route to avoid route conflicts
 */
router.get(
  '/admins',
  asyncHandler(async (req, res) => {
    // Check if user has admin role
    if (!req.user.roles || !req.user.roles.includes('admin')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Admin access required',
      });
    }

    // Get pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Fetch admins from database
    // Return users with any valid admin-related role (admin, pre-sales, sales, vm-manager)
    const validRoles = ['admin', 'pre-sales', 'sales', 'vm-manager'];
    const db = getDb();
    const admins = await db.collection('users')
      .find({ roles: { $in: validRoles } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    // Get total count
    const total = await db.collection('users').countDocuments({ roles: { $in: validRoles } });

    // Remove sensitive fields and format response
    const formattedAdmins = admins.map(user => {
      const { passwordHash, ...userWithoutPassword } = user;
      return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        roles: user.roles,
        status: user.status,
        emailVerified: user.emailVerified,
        profile: user.profile,
        permissions: user.permissions,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        metadata: {
          lastLogin: user.metadata?.lastLogin,
          loginCount: user.metadata?.loginCount,
        },
      };
    });

    res.json({
      success: true,
      data: {
        admins: formattedAdmins,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  })
);

/**
 * POST /v1/users/admins
 * Create a new admin user (admin only)
 * NOTE: This must come before /:id route to avoid route conflicts
 */
router.post(
  '/admins',
  asyncHandler(async (req, res) => {
    // Check if user has admin role
    if (!req.user.roles || !req.user.roles.includes('admin')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Admin access required',
      });
    }

    const { email, password, name, roles } = req.body;

    // Validate required fields
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Email, password, and name are required',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Invalid email format',
      });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Password must be at least 8 characters long',
      });
    }

    // Validate roles - roles must be provided and be a non-empty array
    const validRoles = ['admin', 'pre-sales', 'sales', 'vm-manager'];
    let userRoles;

    // Roles must be provided
    if (!roles) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Roles are required',
      });
    }

    // Roles must be an array
    if (!Array.isArray(roles)) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Roles must be an array',
      });
    }

    // Roles array must not be empty
    if (roles.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'At least one role must be provided',
      });
    }
    
    // Validate that all provided roles are valid
    const invalidRoles = roles.filter(role => !validRoles.includes(role));
    if (invalidRoles.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: `Invalid roles: ${invalidRoles.join(', ')}. Valid roles are: ${validRoles.join(', ')}`,
      });
    }
    
    // Use the provided roles exactly as sent
    userRoles = [...roles];

    // Hash password
    const bcrypt = await import('bcrypt');
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create admin user document
    const db = getDb();
    const adminUser = {
      email: email.toLowerCase().trim(),
      passwordHash,
      name: name.trim(),
      roles: userRoles,
      status: 'active',
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: req.user.sub,
      metadata: {
        lastLogin: null,
        loginCount: 0,
        failedLoginAttempts: 0,
        lastPasswordChange: new Date(),
        passwordExpiresAt: null,
      },
      permissions: {
        canManageUsers: true,
        canManageRoles: true,
        canManageLeads: true,
        canManageVMs: true,
        canViewAnalytics: true,
        canManageSettings: true,
      },
      profile: {
        phone: null,
        department: 'Administration',
        jobTitle: 'System Administrator',
        timezone: 'UTC',
        language: 'en',
      },
    };

    // Check if user already exists
    const existingUser = await db.collection('users').findOne({
      email: adminUser.email,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: 'User with this email already exists',
      });
    }

    // Insert new admin user
    const result = await db.collection('users').insertOne(adminUser);

    // Fetch the created user
    const createdUser = await db.collection('users').findOne({
      _id: result.insertedId,
    });

    // Remove sensitive fields
    const { passwordHash: _, ...userWithoutPassword } = createdUser;

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      user: {
        id: createdUser._id.toString(),
        email: createdUser.email,
        name: createdUser.name,
        roles: createdUser.roles,
        status: createdUser.status,
        emailVerified: createdUser.emailVerified,
        profile: createdUser.profile,
        permissions: createdUser.permissions,
        createdAt: createdUser.createdAt,
      },
    });
  })
);

/**
 * PUT /v1/users/admins/:id
 * Update an admin user (admin only)
 * NOTE: This must come before /:id route to avoid route conflicts
 */
router.put(
  '/admins/:id',
  asyncHandler(async (req, res) => {
    // Check if user has admin role
    if (!req.user.roles || !req.user.roles.includes('admin')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Admin access required',
      });
    }

    const { id } = req.params;
    const { email, name, roles } = req.body;

    // Validate required fields
    if (!email || !name) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Email and name are required',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Invalid email format',
      });
    }

    // Validate roles
    const validRoles = ['admin', 'pre-sales', 'sales', 'vm-manager'];
    let userRoles;

    // Roles must be provided
    if (!roles) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Roles are required',
      });
    }

    // Roles must be an array
    if (!Array.isArray(roles)) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Roles must be an array',
      });
    }

    // Roles array must not be empty
    if (roles.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'At least one role must be provided',
      });
    }
    
    // Validate that all provided roles are valid
    const invalidRoles = roles.filter(role => !validRoles.includes(role));
    if (invalidRoles.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: `Invalid roles: ${invalidRoles.join(', ')}. Valid roles are: ${validRoles.join(', ')}`,
      });
    }
    
    // Use the provided roles exactly as sent
    userRoles = [...roles];

    // Get database connection
    const db = getDb();
    const { ObjectId } = await import('mongodb');
    
    // Check if user exists
    let existingUser;
    try {
      existingUser = await db.collection('users').findOne({ 
        _id: new ObjectId(id) 
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Invalid user ID',
      });
    }

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // Check if email is being changed and if new email already exists
    if (email.toLowerCase().trim() !== existingUser.email.toLowerCase()) {
      const emailExists = await db.collection('users').findOne({
        email: email.toLowerCase().trim(),
        _id: { $ne: new ObjectId(id) }
      });

      if (emailExists) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: 'User with this email already exists',
        });
      }
    }

    // Build update object
    const updateFields = {
      email: email.toLowerCase().trim(),
      name: name.trim(),
      roles: userRoles,
      updatedAt: new Date(),
    };

    // Update user in database
    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // Fetch updated user
    const updatedUser = await db.collection('users').findOne({ 
      _id: new ObjectId(id) 
    });

    // Remove sensitive fields
    const { passwordHash, ...userWithoutPassword } = updatedUser;

    res.json({
      success: true,
      message: 'Admin updated successfully',
      user: {
        id: updatedUser._id.toString(),
        email: updatedUser.email,
        name: updatedUser.name,
        roles: updatedUser.roles,
        status: updatedUser.status,
        emailVerified: updatedUser.emailVerified,
        profile: updatedUser.profile,
        permissions: updatedUser.permissions,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
        metadata: {
          lastLogin: updatedUser.metadata?.lastLogin,
          loginCount: updatedUser.metadata?.loginCount,
        },
      },
    });
  })
);

/**
 * PUT /v1/users/me
 * Update current user profile
 */
router.put(
  '/me',
  asyncHandler(async (req, res) => {
    const email = req.user.sub;
    const { name, phone, timezone, language } = req.body;

    // Build update object
    const updateFields = {
      updatedAt: new Date(),
    };

    if (name) updateFields.name = name.trim();
    if (phone !== undefined) updateFields['profile.phone'] = phone;
    if (timezone) updateFields['profile.timezone'] = timezone;
    if (language) updateFields['profile.language'] = language;

    // Update user in database
    const db = getDb();
    const result = await db.collection('users').updateOne(
      { email: email.toLowerCase() },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      throw new NotFoundError('User not found');
    }

    // Fetch updated user
    const user = await db.collection('users').findOne({ 
      email: email.toLowerCase() 
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        profile: user.profile,
      },
    });
  })
);

/**
 * GET /v1/users/:id
 * Get user by ID (admin only)
 * NOTE: This must come after all specific routes like /me and /admins
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Check if user has admin role
    if (!req.user.roles || !req.user.roles.includes('admin')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Admin access required',
      });
    }

    // Fetch user from database
    const db = getDb();
    const { ObjectId } = await import('mongodb');
    
    let user;
    try {
      user = await db.collection('users').findOne({ 
        _id: new ObjectId(id) 
      });
    } catch (error) {
      throw new NotFoundError('Invalid user ID');
    }

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Remove sensitive fields
    const { passwordHash, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: {
        id: user._id.toString(),
        ...userWithoutPassword,
      },
    });
  })
);

export { router as userRouter };

