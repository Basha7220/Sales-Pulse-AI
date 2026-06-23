const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { generateInsights } = require('../services/insightService');

router.get('/', authenticate, async (req, res) => {
  try {
    const filters = {};
    if (req.user.role === 'salesperson') filters.salespersonId = req.user.id;
    else if (req.user.role === 'regional_manager') filters.region = req.user.region;
    const insights = await generateInsights(filters);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

module.exports = router;
