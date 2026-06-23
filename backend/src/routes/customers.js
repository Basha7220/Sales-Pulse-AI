const express = require('express');
const router = express.Router();
const { Customer, Sale } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { Op, fn, col } = require('sequelize');

// GET /api/customers
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, segment, page = 1, limit = 50, search } = req.query;
    const where = {};
    if (status) where.status = status;
    if (segment) where.segment = segment;
    if (search) where.name = { [Op.iLike]: `%${search}%` };

    const { count, rows } = await Customer.findAndCountAll({
      where,
      order: [['lifetimeValue', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    res.json({ data: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

// POST /api/customers
router.post('/', authenticate, async (req, res) => {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// PUT /api/customers/:id
router.put('/:id', authenticate, async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    await customer.update(req.body);
    res.json(customer);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// GET /api/customers/analytics
router.get('/analytics', authenticate, async (req, res) => {
  try {
    const total = await Customer.count();
    const highValue = await Customer.count({ where: { lifetimeValue: { [Op.gte]: 10000 } } });
    const lost = await Customer.count({ where: { status: 'churned' } });
    const returning = await Customer.count({ where: { status: 'returning' } });
    const inactive = await Customer.count({ where: { status: 'inactive' } });

    const avgLTV = await Customer.findOne({
      attributes: [[fn('AVG', col('lifetimeValue')), 'avg']],
      raw: true,
    });
    const avgPurchase = await Customer.findOne({
      attributes: [[fn('AVG', col('avgPurchaseValue')), 'avg']],
      raw: true,
    });

    const churnRate = total > 0 ? parseFloat(((lost / total) * 100).toFixed(2)) : 0;
    const retentionRate = total > 0 ? parseFloat(((returning / total) * 100).toFixed(2)) : 0;

    // Segment breakdown
    const segments = await Customer.findAll({
      attributes: ['segment', [fn('COUNT', col('id')), 'count'], [fn('SUM', col('lifetimeValue')), 'totalValue']],
      group: ['segment'],
      raw: true,
    });

    res.json({
      total, highValue, lost, returning, inactive,
      active: total - lost - inactive,
      avgLifetimeValue: parseFloat(parseFloat(avgLTV?.avg || 0).toFixed(2)),
      avgPurchaseValue: parseFloat(parseFloat(avgPurchase?.avg || 0).toFixed(2)),
      churnRate, retentionRate,
      segments,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get customer analytics' });
  }
});

module.exports = router;
