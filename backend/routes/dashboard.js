/**
 * Dashboard Routes
 * GET /api/dashboard/stats     - Overall statistics
 * GET /api/dashboard/area-wise - Distribution by area
 * GET /api/dashboard/timeline  - Distribution over time
 * GET /api/dashboard/public    - Public transparency data (no auth)
 */

const express = require('express');
const router = express.Router();
const Beneficiary = require('../models/Beneficiary');
const Distribution = require('../models/Distribution');
const { protect } = require('../middleware/auth');

// ============ PUBLIC TRANSPARENCY DASHBOARD ============
router.get('/public', async (req, res) => {
  try {
    const [
      totalBeneficiaries,
      totalDistributions,
      areaStats,
      recentDistributions,
      itemStats
    ] = await Promise.all([
      Beneficiary.countDocuments({ isActive: true }),
      Distribution.countDocuments({ status: 'completed' }),
      // Area-wise distribution count
      Distribution.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$location.area', count: { $sum: 1 }, totalItems: { $sum: { $size: '$items' } } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      // Recent 5 distributions (public view - no personal data)
      Distribution.find({ status: 'completed' })
        .populate('beneficiary', 'location.area familySize')
        .select('location createdAt items blockchainTxHash transactionId')
        .sort({ createdAt: -1 })
        .limit(5),
      // Item type breakdown
      Distribution.aggregate([
        { $match: { status: 'completed' } },
        { $unwind: '$items' },
        { $group: { _id: '$items.name', totalQuantity: { $sum: '$items.quantity' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    // Total people reached
    const totalPeople = await Beneficiary.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, total: { $sum: '$familySize' } } }
    ]);

    // Flagged/fraud count
    const flaggedCount = await Distribution.countDocuments({ status: 'flagged' });

    res.json({
      success: true,
      data: {
        totalBeneficiaries,
        totalDistributions,
        totalPeopleReached: totalPeople[0]?.total || 0,
        flaggedAlerts: flaggedCount,
        areaStats: areaStats.map(a => ({ area: a._id, distributions: a.count })),
        recentDistributions,
        itemBreakdown: itemStats
      }
    });
  } catch (err) {
    console.error('Dashboard public error:', err);
    res.status(500).json({ success: false, message: 'Failed to load dashboard data.' });
  }
});

// ============ ADMIN STATS ============
router.get('/stats', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalBeneficiaries,
      totalDistributions,
      todayDistributions,
      weekDistributions,
      flaggedCount,
      activeVolunteers
    ] = await Promise.all([
      Beneficiary.countDocuments({ isActive: true }),
      Distribution.countDocuments({ status: 'completed' }),
      Distribution.countDocuments({ createdAt: { $gte: today }, status: 'completed' }),
      Distribution.countDocuments({ createdAt: { $gte: weekAgo }, status: 'completed' }),
      Distribution.countDocuments({ status: 'flagged' }),
      Distribution.distinct('distributedBy', { createdAt: { $gte: weekAgo } })
    ]);

    const totalPeople = await Beneficiary.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, total: { $sum: '$familySize' } } }
    ]);

    res.json({
      success: true,
      data: {
        totalBeneficiaries,
        totalDistributions,
        todayDistributions,
        weekDistributions,
        flaggedCount,
        activeVolunteers: activeVolunteers.length,
        totalPeopleReached: totalPeople[0]?.total || 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
});

// ============ AREA-WISE BREAKDOWN ============
router.get('/area-wise', protect, async (req, res) => {
  try {
    const areaData = await Distribution.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$location.area',
          distributions: { $sum: 1 },
          coordinates: { $first: '$location.coordinates' }
        }
      },
      { $sort: { distributions: -1 } }
    ]);

    const beneficiaryByArea = await Beneficiary.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$location.area',
          beneficiaries: { $sum: 1 },
          families: { $sum: 1 },
          people: { $sum: '$familySize' }
        }
      }
    ]);

    // Merge the two datasets
    const areaMap = {};
    beneficiaryByArea.forEach(a => { areaMap[a._id] = { ...a }; });
    const merged = areaData.map(a => ({
      area: a._id,
      distributions: a.distributions,
      coordinates: a.coordinates,
      ...(areaMap[a._id] || { beneficiaries: 0, people: 0 })
    }));

    res.json({ success: true, data: merged });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Area data fetch failed.' });
  }
});

// ============ TIMELINE (last 7 days) ============
router.get('/timeline', protect, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const timeline = await Distribution.aggregate([
      { $match: { createdAt: { $gte: startDate }, status: 'completed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const registrations = await Beneficiary.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ success: true, data: { distributions: timeline, registrations } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Timeline fetch failed.' });
  }
});

// ============ LOCATIONS (for map) ============
router.get('/locations', async (req, res) => {
  try {
    const locations = await Beneficiary.find({ isActive: true })
      .select('location.area location.city location.coordinates familySize disasterType')
      .limit(200);

    res.json({ success: true, data: locations });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Locations fetch failed.' });
  }
});

module.exports = router;
