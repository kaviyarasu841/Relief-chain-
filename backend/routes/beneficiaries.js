/**
 * Beneficiary Routes
 * POST /api/beneficiaries        - Register beneficiary + generate QR
 * GET  /api/beneficiaries        - List all beneficiaries
 * GET  /api/beneficiaries/:id    - Get single beneficiary
 * GET  /api/beneficiaries/qr/:uniqueId - Get QR code data
 * PUT  /api/beneficiaries/:id    - Update beneficiary
 */

const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { body, validationResult } = require('express-validator');
const Beneficiary = require('../models/Beneficiary');
const { protect, authorize } = require('../middleware/auth');
const blockchainService = require('../blockchain/service');

// ============ CREATE BENEFICIARY ============
router.post('/', protect, authorize('admin', 'volunteer'), [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('familySize').isInt({ min: 1, max: 50 }).withMessage('Family size must be 1-50'),
  body('location.address').notEmpty().withMessage('Address is required'),
  body('location.area').notEmpty().withMessage('Area is required'),
  body('location.city').notEmpty().withMessage('City is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, familySize, location, phone, specialNeeds, disasterType } = req.body;

    // Create beneficiary first to get uniqueId
    const beneficiary = new Beneficiary({
      name,
      familySize,
      location,
      phone,
      specialNeeds,
      disasterType: disasterType || 'other',
      registeredBy: req.user._id
    });

    // Generate QR code containing the uniqueId + verification URL
    const qrData = JSON.stringify({
      id: beneficiary.uniqueId,
      name: beneficiary.name,
      verifyUrl: `${process.env.QR_CODE_BASE_URL || 'http://localhost:3000/scan'}/${beneficiary.uniqueId}`
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      quality: 0.92,
      margin: 1,
      color: { dark: '#1a1a2e', light: '#FFFFFF' },
      width: 300
    });

    beneficiary.qrCode = qrCodeDataUrl;

    // Register on blockchain (async, non-blocking)
    const blockchainResult = await blockchainService.registerBeneficiary(
      beneficiary.uniqueId,
      { name, familySize, location }
    );

    beneficiary.blockchainTxHash = blockchainResult.txHash;
    beneficiary.dataHash = blockchainResult.dataHash;

    await beneficiary.save();

    res.status(201).json({
      success: true,
      message: 'Beneficiary registered successfully',
      data: {
        ...beneficiary.toObject(),
        blockchain: {
          txHash: blockchainResult.txHash,
          simulated: blockchainResult.simulated
        }
      }
    });
  } catch (err) {
    console.error('Create beneficiary error:', err);
    res.status(500).json({ success: false, message: 'Failed to register beneficiary.' });
  }
});

// ============ GET ALL BENEFICIARIES ============
router.get('/', protect, async (req, res) => {
  try {
    const { area, search, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };

    if (area) query['location.area'] = { $regex: area, $options: 'i' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { uniqueId: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [beneficiaries, total] = await Promise.all([
      Beneficiary.find(query)
        .populate('registeredBy', 'name email')
        .select('-qrCode') // Exclude large QR data from list
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Beneficiary.countDocuments(query)
    ]);

    res.json({
      success: true,
      count: beneficiaries.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: beneficiaries
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch beneficiaries.' });
  }
});

// ============ GET BENEFICIARY BY UNIQUE ID (for QR scan) ============
router.get('/scan/:uniqueId', async (req, res) => {
  try {
    const beneficiary = await Beneficiary.findOne({ uniqueId: req.params.uniqueId, isActive: true })
      .populate('registeredBy', 'name')
      .populate({
        path: 'distributionHistory',
        options: { sort: { createdAt: -1 }, limit: 5 }
      });

    if (!beneficiary) {
      return res.status(404).json({ success: false, message: 'Beneficiary not found.' });
    }

    // Check last distribution time (fraud prevention)
    const Distribution = require('../models/Distribution');
    const lastDistrib = await Distribution.findOne({ beneficiary: beneficiary._id })
      .sort({ createdAt: -1 });

    const COOLDOWN_HOURS = 24;
    let canReceiveAid = true;
    let nextEligibleTime = null;

    if (lastDistrib) {
      const hoursSinceLast = (Date.now() - lastDistrib.createdAt.getTime()) / (1000 * 60 * 60);
      if (hoursSinceLast < COOLDOWN_HOURS) {
        canReceiveAid = false;
        nextEligibleTime = new Date(lastDistrib.createdAt.getTime() + COOLDOWN_HOURS * 60 * 60 * 1000);
      }
    }

    res.json({
      success: true,
      data: {
        ...beneficiary.toObject(),
        canReceiveAid,
        nextEligibleTime,
        lastDistribution: lastDistrib ? lastDistrib.createdAt : null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Scan lookup failed.' });
  }
});

// ============ GET SINGLE BENEFICIARY ============
router.get('/:id', protect, async (req, res) => {
  try {
    const beneficiary = await Beneficiary.findById(req.params.id)
      .populate('registeredBy', 'name email');

    if (!beneficiary) {
      return res.status(404).json({ success: false, message: 'Beneficiary not found.' });
    }

    res.json({ success: true, data: beneficiary });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch beneficiary.' });
  }
});

// ============ UPDATE BENEFICIARY ============
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const allowed = ['name', 'familySize', 'phone', 'specialNeeds', 'isActive'];
    const updates = {};
    allowed.forEach(key => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });

    const beneficiary = await Beneficiary.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true
    });

    if (!beneficiary) {
      return res.status(404).json({ success: false, message: 'Beneficiary not found.' });
    }

    res.json({ success: true, message: 'Beneficiary updated', data: beneficiary });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Update failed.' });
  }
});

module.exports = router;
