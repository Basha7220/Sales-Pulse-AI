const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { calculateKPIs, getRevenueTrend, getFunnelData } = require('../services/kpiService');
const { generateInsights } = require('../services/insightService');

// GET /api/dashboard
router.get('/', authenticate, async (req, res) => {
  try {
    const filters = {};
    if (req.user.role === 'salesperson') filters.salespersonId = req.user.id;
    else if (req.user.role === 'regional_manager') filters.region = req.user.region;
    if (req.query.startDate) filters.startDate = req.query.startDate;
    if (req.query.endDate) filters.endDate = req.query.endDate;
    if (req.query.salespersonId && req.user.role !== 'salesperson') filters.salespersonId = req.query.salespersonId;

    const [kpis, insights] = await Promise.all([
      calculateKPIs(filters),
      generateInsights(filters),
    ]);

    res.json({ kpis, insights, generatedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

// GET /api/dashboard/revenue-trend
router.get('/revenue-trend', authenticate, async (req, res) => {
  try {
    const filters = {};
    if (req.user.role === 'salesperson') filters.salespersonId = req.user.id;
    const trend = await getRevenueTrend(filters);
    res.json(trend);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load trend' });
  }
});

// GET /api/dashboard/funnel
router.get('/funnel', authenticate, async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'salesperson') where.assignedTo = req.user.id;
    const funnel = await getFunnelData(where);
    res.json(funnel);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load funnel' });
  }
});

module.exports = router;
