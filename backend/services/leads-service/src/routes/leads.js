import express from 'express';
import { asyncHandler } from '../../../libs/common/error.js';

const router = express.Router();

/**
 * GET /v1/leads
 * Get all leads (with pagination)
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;

    // TODO: Fetch leads from database
    // const leads = await db.collection('leads')
    //   .find({})
    //   .skip((page - 1) * limit)
    //   .limit(parseInt(limit))
    //   .toArray();

    // Placeholder response
    const leads = [
      {
        id: '1',
        name: 'Demo Lead',
        email: 'lead@example.com',
        status: 'new',
        createdAt: new Date().toISOString(),
      },
    ];

    res.json({
      success: true,
      leads,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: 1, // TODO: Get from database
      },
    });
  })
);

/**
 * POST /v1/leads
 * Create a new lead
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, email, company } = req.body;

    // TODO: Validate input
    // TODO: Create lead in database

    const lead = {
      id: 'new-id', // TODO: Generate proper ID
      name,
      email,
      company,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    res.status(201).json({
      success: true,
      lead,
    });
  })
);

/**
 * GET /v1/leads/:id
 * Get lead by ID
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // TODO: Fetch lead from database

    res.json({
      success: true,
      lead: {
        id,
        name: 'Demo Lead',
        email: 'lead@example.com',
        status: 'new',
      },
    });
  })
);

/**
 * PUT /v1/leads/:id/status
 * Update lead status
 */
router.put(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    // TODO: Validate status
    // TODO: Update lead in database

    res.json({
      success: true,
      message: 'Lead status updated',
      lead: {
        id,
        status,
      },
    });
  })
);

export { router as leadsRouter };

