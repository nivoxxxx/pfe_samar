import express from 'express';
import { ObjectId } from 'mongodb';
import { asyncHandler, NotFoundError, ValidationError } from '../../../libs/common/error.js';
import { getDb } from '../db/index.js';

const router = express.Router();

/**
 * GET /v1/customers
 * Get all customers (with pagination)
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    // Support both pageIndex/pageSize (frontend) and page/limit (standard)
    const pageIndex = req.query.pageIndex || req.query.page || 1;
    const pageSize = req.query.pageSize || req.query.limit || 10;
    const query = req.query.query || '';
    const sort = req.query.sort || {};
    
    const db = getDb();
    const customersCollection = db.collection('customers');

    const pageNum = parseInt(pageIndex);
    const limitNum = parseInt(pageSize);
    const skip = (pageNum - 1) * limitNum;

    // Build search query
    const searchQuery = {};
    if (query) {
      searchQuery.$or = [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
      ];
    }

    // Build sort object
    let sortObj = { createdAt: -1 }; // Default sort by creation date
    if (sort && typeof sort === 'object') {
      const sortKey = sort.key || sort['key'];
      const sortOrder = sort.order || sort['order'];
      if (sortKey) {
        sortObj = { [sortKey]: sortOrder === 'asc' ? 1 : -1 };
      }
    }

    // Fetch customers from database
    const [customers, total] = await Promise.all([
      customersCollection
        .find(searchQuery)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      customersCollection.countDocuments(searchQuery),
    ]);

    // Convert MongoDB _id to id and format for frontend compatibility
    const formattedCustomers = customers.map((customer) => {
      // Build name from firstName and lastName
      const name = `${customer.firstName || ''} ${customer.lastName || ''}`.trim();
      
      // Build location string
      const location = [customer.city, customer.country].filter(Boolean).join(', ') || '';
      
      // Format customer data to match frontend expectations
      return {
        id: customer._id.toString(),
        name: name || customer.email,
        firstName: customer.firstName || '',
        lastName: customer.lastName || '',
        email: customer.email || '',
        img: customer.img || '',
        role: 'Customer', // Default role
        lastOnline: customer.lastOnline || (customer.createdAt ? new Date(customer.createdAt).getTime() : Date.now()),
        status: customer.banAccount ? 'banned' : (customer.accountVerified ? 'active' : 'pending'),
        personalInfo: {
          location: location,
          title: '',
          birthday: '',
          phoneNumber: customer.phoneNumber || '',
          dialCode: customer.dialCode || '',
          address: customer.address || '',
          postcode: customer.postcode || '',
          city: customer.city || '',
          country: customer.country || '',
          facebook: '',
          twitter: '',
          pinterest: '',
          linkedIn: '',
        },
        orderHistory: customer.orderHistory || [],
        paymentMethod: customer.paymentMethod || [],
        subscription: customer.subscription || [],
        totalSpending: customer.totalSpending || 0,
        tags: customer.tags || [],
        leadStatus: customer.leadStatus || 'Open Lead',
        projectData: {
          notes: Array.isArray(customer.projectData?.notes) ? customer.projectData.notes : [],
          attachedVMs: Array.isArray(customer.projectData?.attachedVMs) ? customer.projectData.attachedVMs : [],
        },
      };
    });

    res.json({
      list: formattedCustomers,
      total: total,
    });
  })
);

/**
 * POST /v1/customers
 * Create a new customer
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      dialCode,
      country,
      address,
      city,
      postcode,
      img = '',
      tags = [],
      banAccount = false,
      accountVerified = true,
    } = req.body;

    // Validate input
    if (!firstName || !lastName || !email) {
      throw new ValidationError('First name, last name, and email are required');
    }

    const db = getDb();
    const customersCollection = db.collection('customers');

    // Check if email already exists
    const existingCustomer = await customersCollection.findOne({ email });
    if (existingCustomer) {
      throw new ValidationError('Customer with this email already exists');
    }

    // Create customer in database
    const customer = {
      firstName,
      lastName,
      email,
      phoneNumber: phoneNumber || '',
      dialCode: dialCode || '',
      country: country || '',
      address: address || '',
      city: city || '',
      postcode: postcode || '',
      img: img || '',
      tags: tags || [],
      banAccount: banAccount || false,
      accountVerified: accountVerified !== undefined ? accountVerified : true,
      leadStatus: 'Open Lead', // Default lead status
      projectData: {
        notes: [], // Array of note objects
        attachedVMs: [],
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await customersCollection.insertOne(customer);
    const insertedCustomer = await customersCollection.findOne({ _id: result.insertedId });

    // Format response
    const formattedCustomer = {
      ...insertedCustomer,
      id: insertedCustomer._id.toString(),
      _id: undefined,
      createdAt: insertedCustomer.createdAt.toISOString(),
      updatedAt: insertedCustomer.updatedAt.toISOString(),
    };

    req.logger.info('Customer created', { customerId: formattedCustomer.id, email: formattedCustomer.email });

    res.status(201).json({
      success: true,
      customer: formattedCustomer,
    });
  })
);

/**
 * GET /v1/customers/:id
 * Get customer by ID
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    const customer = await customersCollection.findOne({ _id: new ObjectId(id) });

    if (!customer) {
      throw new NotFoundError('Customer');
    }

    // Build name from firstName and lastName
    const name = `${customer.firstName || ''} ${customer.lastName || ''}`.trim();
    
    // Build location string
    const location = [customer.city, customer.country].filter(Boolean).join(', ') || '';

    // Format customer data to match frontend expectations (same as list endpoint)
    const formattedCustomer = {
      id: customer._id.toString(),
      name: name || customer.email,
      firstName: customer.firstName || '',
      lastName: customer.lastName || '',
      email: customer.email || '',
      img: customer.img || '',
      role: 'Customer', // Default role
      lastOnline: customer.lastOnline || (customer.createdAt ? new Date(customer.createdAt).getTime() : Date.now()),
      status: customer.banAccount ? 'banned' : (customer.accountVerified ? 'active' : 'pending'),
      personalInfo: {
        location: location,
        title: '',
        birthday: '',
        phoneNumber: customer.phoneNumber || '',
        dialCode: customer.dialCode || '',
        address: customer.address || '',
        postcode: customer.postcode || '',
        city: customer.city || '',
        country: customer.country || '',
        facebook: '',
        twitter: '',
        pinterest: '',
        linkedIn: '',
      },
      orderHistory: customer.orderHistory || [],
      paymentMethod: customer.paymentMethod || [],
      subscription: customer.subscription || [],
      totalSpending: customer.totalSpending || 0,
      tags: customer.tags || [],
      leadStatus: customer.leadStatus || 'Open Lead',
      projectData: customer.projectData || { notes: [], attachedVMs: [] },
    };

    res.json(formattedCustomer);
  })
);

/**
 * POST /v1/customers/:id/project/notes
 * Add a note to customer project
 */
router.post(
  '/:id/project/notes',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;
    const db = getDb();
    const customersCollection = db.collection('customers');
    const usersCollection = db.collection('users');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Validate content
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      throw new ValidationError('Note content is required');
    }

    // Check if customer exists
    const existingCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingCustomer) {
      throw new NotFoundError('Customer');
    }

    // Get current user info from database
    const userEmail = req.user.sub; // Email from JWT
    const currentUser = await usersCollection.findOne({ email: userEmail.toLowerCase() });
    const adminName = currentUser?.name || userEmail;
    const adminEmail = userEmail;

    // Create note object
    const note = {
      id: new ObjectId().toString(), // Generate unique ID for the note
      content: content.trim(),
      createdAt: new Date(),
      createdBy: adminName,
      createdById: adminEmail,
    };

    // Ensure projectData.notes is an array before pushing
    // First, check and fix the structure if needed
    const projectData = existingCustomer.projectData || {};
    const notes = Array.isArray(projectData.notes) ? projectData.notes : [];
    const attachedVMs = Array.isArray(projectData.attachedVMs) ? projectData.attachedVMs : [];

    // Add the new note to the array
    notes.push(note);

    // Update the customer with the corrected structure
    await customersCollection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          'projectData.notes': notes,
          'projectData.attachedVMs': attachedVMs,
          updatedAt: new Date() 
        }
      }
    );

    // Fetch updated customer
    const updatedCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });

    // Format response (same as GET endpoint)
    const name = `${updatedCustomer.firstName || ''} ${updatedCustomer.lastName || ''}`.trim();
    const location = [updatedCustomer.city, updatedCustomer.country].filter(Boolean).join(', ') || '';

    const formattedCustomer = {
      id: updatedCustomer._id.toString(),
      name: name || updatedCustomer.email,
      firstName: updatedCustomer.firstName || '',
      lastName: updatedCustomer.lastName || '',
      email: updatedCustomer.email || '',
      img: updatedCustomer.img || '',
      role: 'Customer',
      lastOnline: updatedCustomer.lastOnline || (updatedCustomer.createdAt ? new Date(updatedCustomer.createdAt).getTime() : Date.now()),
      status: updatedCustomer.banAccount ? 'banned' : (updatedCustomer.accountVerified ? 'active' : 'pending'),
      personalInfo: {
        location: location,
        title: '',
        birthday: '',
        phoneNumber: updatedCustomer.phoneNumber || '',
        dialCode: updatedCustomer.dialCode || '',
        address: updatedCustomer.address || '',
        postcode: updatedCustomer.postcode || '',
        city: updatedCustomer.city || '',
        country: updatedCustomer.country || '',
        facebook: '',
        twitter: '',
        pinterest: '',
        linkedIn: '',
      },
      orderHistory: updatedCustomer.orderHistory || [],
      paymentMethod: updatedCustomer.paymentMethod || [],
      subscription: updatedCustomer.subscription || [],
      totalSpending: updatedCustomer.totalSpending || 0,
      tags: updatedCustomer.tags || [],
      leadStatus: updatedCustomer.leadStatus || 'Open Lead',
      projectData: {
        notes: Array.isArray(updatedCustomer.projectData?.notes) ? updatedCustomer.projectData.notes : [],
        attachedVMs: Array.isArray(updatedCustomer.projectData?.attachedVMs) ? updatedCustomer.projectData.attachedVMs : [],
      },
    };

    req.logger.info('Project note added', { customerId: id, noteId: note.id, createdBy: adminEmail });

    res.status(201).json(formattedCustomer);
  })
);

/**
 * DELETE /v1/customers/:id/project/notes/:noteId
 * Delete a note from customer project (only by creator)
 */
router.delete(
  '/:id/project/notes/:noteId',
  asyncHandler(async (req, res) => {
    const { id, noteId } = req.params;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Check if customer exists
    const existingCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingCustomer) {
      throw new NotFoundError('Customer');
    }

    // Find the note - ensure notes is an array
    const projectData = existingCustomer.projectData || {};
    const notes = Array.isArray(projectData.notes) ? projectData.notes : [];
    const note = notes.find(n => n.id === noteId);

    if (!note) {
      throw new NotFoundError('Note');
    }

    // Check if current user is the creator of the note
    const userEmail = req.user.sub; // Email from JWT
    if (note.createdById !== userEmail) {
      throw new ValidationError('You can only delete your own notes');
    }

    // Remove note from array
    const updatedNotes = notes.filter(n => n.id !== noteId);
    const attachedVMs = Array.isArray(projectData.attachedVMs) ? projectData.attachedVMs : [];

    // Update with the filtered array
    await customersCollection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          'projectData.notes': updatedNotes,
          'projectData.attachedVMs': attachedVMs,
          updatedAt: new Date() 
        }
      }
    );

    // Fetch updated customer
    const updatedCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });

    // Format response (same as GET endpoint)
    const name = `${updatedCustomer.firstName || ''} ${updatedCustomer.lastName || ''}`.trim();
    const location = [updatedCustomer.city, updatedCustomer.country].filter(Boolean).join(', ') || '';

    const formattedCustomer = {
      id: updatedCustomer._id.toString(),
      name: name || updatedCustomer.email,
      firstName: updatedCustomer.firstName || '',
      lastName: updatedCustomer.lastName || '',
      email: updatedCustomer.email || '',
      img: updatedCustomer.img || '',
      role: 'Customer',
      lastOnline: updatedCustomer.lastOnline || (updatedCustomer.createdAt ? new Date(updatedCustomer.createdAt).getTime() : Date.now()),
      status: updatedCustomer.banAccount ? 'banned' : (updatedCustomer.accountVerified ? 'active' : 'pending'),
      personalInfo: {
        location: location,
        title: '',
        birthday: '',
        phoneNumber: updatedCustomer.phoneNumber || '',
        dialCode: updatedCustomer.dialCode || '',
        address: updatedCustomer.address || '',
        postcode: updatedCustomer.postcode || '',
        city: updatedCustomer.city || '',
        country: updatedCustomer.country || '',
        facebook: '',
        twitter: '',
        pinterest: '',
        linkedIn: '',
      },
      orderHistory: updatedCustomer.orderHistory || [],
      paymentMethod: updatedCustomer.paymentMethod || [],
      subscription: updatedCustomer.subscription || [],
      totalSpending: updatedCustomer.totalSpending || 0,
      tags: updatedCustomer.tags || [],
      leadStatus: updatedCustomer.leadStatus || 'Open Lead',
      projectData: {
        notes: Array.isArray(updatedCustomer.projectData?.notes) ? updatedCustomer.projectData.notes : [],
        attachedVMs: Array.isArray(updatedCustomer.projectData?.attachedVMs) ? updatedCustomer.projectData.attachedVMs : [],
      },
    };

    req.logger.info('Project note deleted', { customerId: id, noteId, deletedBy: userEmail });

    res.json(formattedCustomer);
  })
);

/**
 * PUT /v1/customers/:id
 * Update customer
 */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Check if customer exists
    const existingCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingCustomer) {
      throw new NotFoundError('Customer');
    }

    // Prepare update data (exclude _id and id from update)
    const { _id, id: customerId, ...updateData } = req.body;
    updateData.updatedAt = new Date();

    // Update customer in database
    await customersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    // Fetch updated customer
    const updatedCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });

    // Format response
    const formattedCustomer = {
      ...updatedCustomer,
      id: updatedCustomer._id.toString(),
      _id: undefined,
      createdAt: updatedCustomer.createdAt.toISOString(),
      updatedAt: updatedCustomer.updatedAt.toISOString(),
    };

    req.logger.info('Customer updated', { customerId: id });

    res.json({
      success: true,
      customer: formattedCustomer,
    });
  })
);

/**
 * PUT /v1/customers/:id/lead-status
 * Update customer lead status
 */
router.put(
  '/:id/lead-status',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { leadStatus } = req.body;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Validate leadStatus
    const validStatuses = ['Open Lead', 'Lead Qualified', 'Customer', 'Lost', 'Closed'];
    if (!leadStatus || !validStatuses.includes(leadStatus)) {
      throw new ValidationError(`Lead status must be one of: ${validStatuses.join(', ')}`);
    }

    // Check if customer exists
    const existingCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingCustomer) {
      throw new NotFoundError('Customer');
    }

    // Update lead status
    await customersCollection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          leadStatus,
          updatedAt: new Date(),
        } 
      }
    );

    // Fetch updated customer
    const updatedCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });

    // Format response (same as GET endpoint)
    const name = `${updatedCustomer.firstName || ''} ${updatedCustomer.lastName || ''}`.trim();
    const location = [updatedCustomer.city, updatedCustomer.country].filter(Boolean).join(', ') || '';

    const formattedCustomer = {
      id: updatedCustomer._id.toString(),
      name: name || updatedCustomer.email,
      firstName: updatedCustomer.firstName || '',
      lastName: updatedCustomer.lastName || '',
      email: updatedCustomer.email || '',
      img: updatedCustomer.img || '',
      role: 'Customer',
      lastOnline: updatedCustomer.lastOnline || (updatedCustomer.createdAt ? new Date(updatedCustomer.createdAt).getTime() : Date.now()),
      status: updatedCustomer.banAccount ? 'banned' : (updatedCustomer.accountVerified ? 'active' : 'pending'),
      personalInfo: {
        location: location,
        title: '',
        birthday: '',
        phoneNumber: updatedCustomer.phoneNumber || '',
        dialCode: updatedCustomer.dialCode || '',
        address: updatedCustomer.address || '',
        postcode: updatedCustomer.postcode || '',
        city: updatedCustomer.city || '',
        country: updatedCustomer.country || '',
        facebook: '',
        twitter: '',
        pinterest: '',
        linkedIn: '',
      },
      orderHistory: updatedCustomer.orderHistory || [],
      paymentMethod: updatedCustomer.paymentMethod || [],
      subscription: updatedCustomer.subscription || [],
      totalSpending: updatedCustomer.totalSpending || 0,
      tags: updatedCustomer.tags || [],
      leadStatus: updatedCustomer.leadStatus || 'Open Lead',
      projectData: {
        notes: Array.isArray(updatedCustomer.projectData?.notes) ? updatedCustomer.projectData.notes : [],
        attachedVMs: Array.isArray(updatedCustomer.projectData?.attachedVMs) ? updatedCustomer.projectData.attachedVMs : [],
      },
    };

    req.logger.info('Customer lead status updated', { customerId: id, leadStatus });

    res.json(formattedCustomer);
  })
);

/**
 * PUT /v1/customers/:id/project
 * Update customer project data (notes and attached VMs)
 */
router.put(
  '/:id/project',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { notes, attachedVMs } = req.body;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Check if customer exists
    const existingCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });
    if (!existingCustomer) {
      throw new NotFoundError('Customer');
    }

    // Validate attachedVMs is an array if provided
    if (attachedVMs !== undefined && !Array.isArray(attachedVMs)) {
      throw new ValidationError('attachedVMs must be an array');
    }

    // Prepare update data
    const updateData = {
      updatedAt: new Date(),
    };

    if (attachedVMs !== undefined) {
      updateData['projectData.attachedVMs'] = attachedVMs;
    }

    // Use $set with dot notation to update nested fields
    await customersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    // Fetch updated customer
    const updatedCustomer = await customersCollection.findOne({ _id: new ObjectId(id) });

    // Format response (same as GET endpoint)
    const name = `${updatedCustomer.firstName || ''} ${updatedCustomer.lastName || ''}`.trim();
    const location = [updatedCustomer.city, updatedCustomer.country].filter(Boolean).join(', ') || '';

    const formattedCustomer = {
      id: updatedCustomer._id.toString(),
      name: name || updatedCustomer.email,
      firstName: updatedCustomer.firstName || '',
      lastName: updatedCustomer.lastName || '',
      email: updatedCustomer.email || '',
      img: updatedCustomer.img || '',
      role: 'Customer',
      lastOnline: updatedCustomer.lastOnline || (updatedCustomer.createdAt ? new Date(updatedCustomer.createdAt).getTime() : Date.now()),
      status: updatedCustomer.banAccount ? 'banned' : (updatedCustomer.accountVerified ? 'active' : 'pending'),
      personalInfo: {
        location: location,
        title: '',
        birthday: '',
        phoneNumber: updatedCustomer.phoneNumber || '',
        dialCode: updatedCustomer.dialCode || '',
        address: updatedCustomer.address || '',
        postcode: updatedCustomer.postcode || '',
        city: updatedCustomer.city || '',
        country: updatedCustomer.country || '',
        facebook: '',
        twitter: '',
        pinterest: '',
        linkedIn: '',
      },
      orderHistory: updatedCustomer.orderHistory || [],
      paymentMethod: updatedCustomer.paymentMethod || [],
      subscription: updatedCustomer.subscription || [],
      totalSpending: updatedCustomer.totalSpending || 0,
      tags: updatedCustomer.tags || [],
      leadStatus: updatedCustomer.leadStatus || 'Open Lead',
      projectData: {
        notes: Array.isArray(updatedCustomer.projectData?.notes) ? updatedCustomer.projectData.notes : [],
        attachedVMs: Array.isArray(updatedCustomer.projectData?.attachedVMs) ? updatedCustomer.projectData.attachedVMs : [],
      },
    };

    req.logger.info('Customer project data updated', { customerId: id });

    res.json(formattedCustomer);
  })
);

/**
 * DELETE /v1/customers/:id
 * Delete customer
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();
    const customersCollection = db.collection('customers');

    // Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      throw new NotFoundError('Customer');
    }

    // Check if customer exists and delete
    const result = await customersCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new NotFoundError('Customer');
    }

    req.logger.info('Customer deleted', { customerId: id });

    res.json({
      success: true,
      message: 'Customer deleted',
    });
  })
);

export { router as customersRouter };

