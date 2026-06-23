const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { buildLeaderboard } = require('../services/kpiService');

// GET /api/leaderboard
router.get('/', authenticate, async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const leaderboard = await buildLeaderboard();
    res.json(leaderboard.slice(0, parseInt(limit)));
  } catch (err) {
    res.status(500).json({ error: 'Failed to build leaderboard' });
  }
});

module.exports = router;
