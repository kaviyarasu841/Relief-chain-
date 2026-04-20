/**
 * Distribution Routes
 * POST /api/distributions          - Record a new distribution
 * GET  /api/distributions          - List all distributions
 * GET  /api/distributions/:id      - Single distribution
 * GET  /api/distributions/beneficiary/:beneficiaryId - History for one beneficiary
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Distribution = require('../models/Distribution');
const Beneficiary = require('../models/Beneficiary');
const { protect, authorize } = require('../middleware/auth');
const blockchainService = require('../blockchain/service');

// ============ RECORD DISTRIBUTION ============
router.post('/', protect, authorize('admin', 'volunteer'), [
  body('beneficiaryUniqueId').notEmpty().withMessage('Beneficiary ID is required'),
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.name').isIn(['food', 'water', 'medicine', 'clothing', 'shelter_kit', 'hygiene_kit', 'other'])
    .withMessage('Invalid item type'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be positive'),
  body('items.*.unit').isIn(['kg', 'liters', 'packets', 'pieces', 'kits', 'tablets', 'boxes'])
    .withMessage('Invalid unit'),
  body('location.area').notEmpty().withMessage('Distribution area is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { beneficiaryUniqueId, items, location, notes } = req.body;

    // Find the beneficiary
    const beneficiary = await Beneficiary.findOne({ uniqueId: beneficiaryUniqueId, isActive: true });
    if (!beneficiary) {
      return res.status(404).json({ success: false, message: 'Beneficiary not found or inactive.' });
    }

    // ===== FRAUD PREVENTION: Check cooldown period =====
    const COOLDOWN_HOURS = 24;
    const cooldownStart = new Date(Date.now() - COOLDOWN_HOURS * 60 * 60 * 1000);

    const recentDistribution = await Distribution.findOne({
      beneficiary: beneficiary._id,
      status: 'completed',
      createdAt: { $gte: cooldownStart }
    });

    if (recentDistribution) {
      const nextEligible = new Date(recentDistribution.createdAt.getTime() + COOLDOWN_HOURS * 3600000);
      return res.status(409).json({
        success: false,
        isDuplicate: true,
        message: `This beneficiary already received aid within the last ${COOLDOWN_HOURS} hours.`,
        lastDistribution: recentDistribution.createdAt,
        nextEligibleTime: nextEligible
      });
    }

    // Create the distribution record
    const distribution = new Distribution({
      beneficiary: beneficiary._id,
      beneficiaryUniqueId: beneficiary.uniqueId,
      distributedBy: req.user._id,
      items,
      location: {
        area: location.area || beneficiary.location.area,
        coordinates: location.coordinates || beneficiary.location.coordinates
      },
      notes
    });

    // Record on blockchain
    const blockchainResult = await blockchainService.recordDistribution({
      beneficiaryUniqueId: beneficiary.uniqueId,
      transactionId: distribution.transactionId,
      items
    });

    distribution.blockchainTxHash = blockchainResult.txHash;
    distribution.blockchainBlockNumber = blockchainResult.blockNumber;

    await distribution.save();

    // Add distribution reference to beneficiary
    beneficiary.distributionHistory.push(distribution._id);
    await beneficiary.save({ validateBeforeSave: false });

    await distribution.populate('distributedBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Distribution recorded successfully',
      data: distribution,
      blockchain: {
        txHash: blockchainResult.txHash,
        blockNumber: blockchainResult.blockNumber,
        simulated: blockchainResult.simulated
      }
    });
  } catch (err) {
    console.error('Distribution error:', err);
    res.status(500).json({ success: false, message: 'Failed to record distribution.' });
  }
});

// ============ GET ALL DISTRIBUTIONS ============
router.get('/', protect, async (req, res) => {
  try {
    const { area, status, page = 1, limit = 20, startDate, endDate } = req.query;
    const query = {};

    if (area) query['location.area'] = { $regex: area, $options: 'i' };
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Volunteers can only see their own distributions
    if (req.user.role === 'volunteer') {
      query.distributedBy = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [distributions, total] = await Promise.all([
      Distribution.find(query)
        .populate('beneficiary', 'name uniqueId location familySize')
        .populate('distributedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Distribution.countDocuments(query)
    ]);

    res.json({
      success: true,
      count: distributions.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: distributions
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch distributions.' });
  }
});

// ============ GET DISTRIBUTION HISTORY FOR A BENEFICIARY ============
router.get('/beneficiary/:uniqueId', protect, async (req, res) => {
  try {
    const beneficiary = await Beneficiary.findOne({ uniqueId: req.params.uniqueId });
    if (!beneficiary) {
      return res.status(404).json({ success: false, message: 'Beneficiary not found.' });
    }

    const distributions = await Distribution.find({ beneficiary: beneficiary._id })
      .populate('distributedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: distributions.length, data: distributions });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch history.' });
  }
});

// ============ GET SINGLE DISTRIBUTION ============
router.get('/:id', protect, async (req, res) => {
  try {
    const distribution = await Distribution.findById(req.params.id)
      .populate('beneficiary', 'name uniqueId location familySize phone')
      .populate('distributedBy', 'name email');

    if (!distribution) {
      return res.status(404).json({ success: false, message: 'Distribution not found.' });
    }

    res.json({ success: true, data: distribution });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch distribution.' });
  }
});

// ============ FLAG A DISTRIBUTION (Admin only) ============
router.patch('/:id/flag', protect, authorize('admin'), async (req, res) => {
  try {
    const { reason } = req.body;
    const distribution = await Distribution.findByIdAndUpdate(
      req.params.id,
      { status: 'flagged', flagReason: reason, isDuplicate: true },
      { new: true }
    );
    if (!distribution) {
      return res.status(404).json({ success: false, message: 'Distribution not found.' });
    }
    res.json({ success: true, message: 'Distribution flagged', data: distribution });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Flag operation failed.' });
  }
});

module.exports = router;
