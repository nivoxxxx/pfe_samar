import express from 'express';
import { ObjectId } from 'mongodb';
import { asyncHandler, NotFoundError, ValidationError } from '../../../libs/common/error.js';
import { getDb } from '../db/index.js';

const router = express.Router();

// Helper function to generate IP address
function generateIPAddress() {
  const octet = Math.floor(Math.random() * 254) + 1;
  return `192.168.1.${octet}`;
}

/**
 * GET /v1/vms
 * Get all VMs
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const vms = await db.collection('vms').find({}).toArray();

    // Convert MongoDB _id to id string and ensure all fields are present
    const vmList = vms.map(vm => ({
      id: vm._id.toString(),
      name: vm.name || '',
      status: vm.status || 'stopped',
      ipAddress: vm.ipAddress || '',
      cpu: vm.cpu ?? 0,
      ram: vm.ram ?? 0,
      storage: vm.storage ?? 0,
      os: vm.os || '',
      createdAt: vm.createdAt || new Date().toISOString(),
      lastStarted: vm.lastStarted || null,
      lastStopped: vm.lastStopped || null,
    }));

    res.json({
      success: true,
      vms: vmList,
    });
  })
);

/**
 * GET /v1/vms/:id
 * Get VM by ID
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();

    if (!ObjectId.isValid(id)) {
      throw new ValidationError('Invalid VM ID');
    }

    const vm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    if (!vm) {
      throw new NotFoundError('VM');
    }

    res.json({
      success: true,
      vm: {
        id: vm._id.toString(),
        name: vm.name || '',
        status: vm.status || 'stopped',
        ipAddress: vm.ipAddress || '',
        cpu: vm.cpu ?? 0,
        ram: vm.ram ?? 0,
        storage: vm.storage ?? 0,
        os: vm.os || '',
        createdAt: vm.createdAt || new Date().toISOString(),
        lastStarted: vm.lastStarted || null,
        lastStopped: vm.lastStopped || null,
      },
    });
  })
);

/**
 * POST /v1/vms/:id/start
 * Start VM (simulated)
 */
router.post(
  '/:id/start',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();

    if (!ObjectId.isValid(id)) {
      throw new ValidationError('Invalid VM ID');
    }

    const vm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    if (!vm) {
      throw new NotFoundError('VM');
    }

    if (vm.status === 'disabled') {
      throw new ValidationError('Cannot start a disabled VM');
    }

    // TODO: Integrate with hypervisor API
    // await hypervisorClient.startVM(id);

    const now = new Date().toISOString();
    const result = await db.collection('vms').updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'running',
          lastStarted: now,
        },
      }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Failed to update VM status');
    }

    const updatedVm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    req.logger.info('VM started (simulated)', { vmId: id });

    res.json({
      success: true,
      message: 'VM started',
      vm: {
        id: updatedVm._id.toString(),
        name: updatedVm.name,
        status: updatedVm.status,
        ipAddress: updatedVm.ipAddress,
        cpu: updatedVm.cpu,
        ram: updatedVm.ram,
        storage: updatedVm.storage,
        os: updatedVm.os,
        createdAt: updatedVm.createdAt,
        lastStarted: updatedVm.lastStarted,
        lastStopped: updatedVm.lastStopped,
      },
    });
  })
);

/**
 * POST /v1/vms/:id/stop
 * Stop VM (simulated)
 */
router.post(
  '/:id/stop',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();

    if (!ObjectId.isValid(id)) {
      throw new ValidationError('Invalid VM ID');
    }

    const vm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    if (!vm) {
      throw new NotFoundError('VM');
    }

    if (vm.status === 'disabled') {
      throw new ValidationError('Cannot stop a disabled VM');
    }

    // TODO: Integrate with hypervisor API
    // await hypervisorClient.stopVM(id);

    const now = new Date().toISOString();
    const result = await db.collection('vms').updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'stopped',
          lastStopped: now,
        },
      }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Failed to update VM status');
    }

    const updatedVm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    req.logger.info('VM stopped (simulated)', { vmId: id });

    res.json({
      success: true,
      message: 'VM stopped',
      vm: {
        id: updatedVm._id.toString(),
        name: updatedVm.name,
        status: updatedVm.status,
        ipAddress: updatedVm.ipAddress,
        cpu: updatedVm.cpu,
        ram: updatedVm.ram,
        storage: updatedVm.storage,
        os: updatedVm.os,
        createdAt: updatedVm.createdAt,
        lastStarted: updatedVm.lastStarted,
        lastStopped: updatedVm.lastStopped,
      },
    });
  })
);

/**
 * POST /v1/vms/:id/disable
 * Disable VM
 */
router.post(
  '/:id/disable',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const db = getDb();

    if (!ObjectId.isValid(id)) {
      throw new ValidationError('Invalid VM ID');
    }

    const vm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    if (!vm) {
      throw new NotFoundError('VM');
    }

    const result = await db.collection('vms').updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'disabled',
        },
      }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Failed to update VM status');
    }

    const updatedVm = await db.collection('vms').findOne({ _id: new ObjectId(id) });

    req.logger.info('VM disabled', { vmId: id });

    res.json({
      success: true,
      message: 'VM disabled',
      vm: {
        id: updatedVm._id.toString(),
        name: updatedVm.name,
        status: updatedVm.status,
        ipAddress: updatedVm.ipAddress,
        cpu: updatedVm.cpu,
        ram: updatedVm.ram,
        storage: updatedVm.storage,
        os: updatedVm.os,
        createdAt: updatedVm.createdAt,
        lastStarted: updatedVm.lastStarted,
        lastStopped: updatedVm.lastStopped,
      },
    });
  })
);

/**
 * POST /v1/vms
 * Create a new VM
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, os, ipAddress, cpu, ram, storage } = req.body;
    
    // Verify database connection
    let db;
    try {
      db = getDb();
    } catch (dbError) {
      req.logger.error('Database not available', { error: dbError.message });
      throw new Error('Database connection not available');
    }

    // Validate input
    if (!name || !name.trim()) {
      throw new ValidationError('VM name is required');
    }

    if (!os || !os.trim()) {
      throw new ValidationError('Operating system is required');
    }

    // Validate IP address is required
    if (!ipAddress || !ipAddress.trim()) {
      throw new ValidationError('IP address is required');
    }

    // Validate IP address format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipRegex.test(ipAddress.trim())) {
      throw new ValidationError('Invalid IP address format');
    }

    if (!cpu || cpu < 1) {
      throw new ValidationError('CPU must be at least 1');
    }

    if (!ram || ram < 1) {
      throw new ValidationError('RAM must be at least 1 GB');
    }

    if (!storage || storage < 10) {
      throw new ValidationError('Storage must be at least 10 GB');
    }

    // Check if VM with same name already exists
    const existingVm = await db.collection('vms').findOne({ name: name.trim() });
    if (existingVm) {
      throw new ValidationError('VM with this name already exists');
    }

    // Check if IP address is already in use
    const existingVmWithIP = await db.collection('vms').findOne({ ipAddress: ipAddress.trim() });
    if (existingVmWithIP) {
      throw new ValidationError('IP address is already in use');
    }

    // TODO: Create VM via hypervisor API
    // await hypervisorClient.createVM({ name, os, cpu, ram, storage });

    const now = new Date().toISOString();
    const vm = {
      name: name.trim(),
      status: 'stopped',
      ipAddress: ipAddress.trim(),
      cpu: parseInt(cpu),
      ram: parseInt(ram),
      storage: parseInt(storage),
      os: os.trim(),
      createdAt: now,
      lastStarted: null,
      lastStopped: null,
    };

    try {
      const result = await db.collection('vms').insertOne(vm);

      if (!result.insertedId) {
        req.logger.error('Failed to insert VM - no insertedId returned', { vm });
        throw new Error('Failed to create VM in database');
      }

      req.logger.info('VM created successfully', { 
        vmId: result.insertedId.toString(), 
        name: vm.name,
        insertedCount: result.insertedCount 
      });

      res.status(201).json({
        success: true,
        vm: {
          id: result.insertedId.toString(),
          ...vm,
        },
      });
    } catch (insertError) {
      req.logger.error('Error inserting VM into database', { 
        error: insertError.message,
        stack: insertError.stack,
        vm 
      });
      
      // Check if it's a duplicate key error
      if (insertError.code === 11000) {
        throw new ValidationError('VM with this name or IP address already exists');
      }
      
      throw insertError;
    }
  })
);

export { router as vmRouter };

