const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const axios = require('axios');
const logger = require('../utils/logger');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

// GET /api/forecast/revenue
router.get('/revenue', authenticate, async (req, res) => {
  try {
    const { months = 6, salespersonId } = req.query;
    const params = { months: parseInt(months) };
    if (salespersonId) params.salesperson_id = salespersonId;
    const response = await axios.get(`${ML_URL}/forecast/revenue`, { params, timeout: 30000 });
    res.json(response.data);
  } catch (err) {
    logger.error('Forecast error:', err.message);
    res.status(503).json({ error: 'ML service unavailable', details: err.message });
  }
});

// GET /api/forecast/conversion
router.get('/conversion', authenticate, async (req, res) => {
  try {
    const response = await axios.get(`${ML_URL}/forecast/conversion`, { timeout: 30000 });
    res.json(response.data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable' });
  }
});

// POST /api/forecast/retrain
router.post('/retrain', authenticate, async (req, res) => {
  try {
    const response = await axios.post(`${ML_URL}/forecast/retrain`, req.body, { timeout: 120000 });
    res.json(response.data);
  } catch (err) {
    res.status(503).json({ error: 'Retraining failed', details: err.message });
  }
});

// GET /api/forecast/models
router.get('/models', authenticate, async (req, res) => {
  try {
    const response = await axios.get(`${ML_URL}/forecast/models`, { timeout: 10000 });
    res.json(response.data);
  } catch (err) {
    res.status(503).json({ error: 'ML service unavailable' });
  }
});

module.exports = router;
