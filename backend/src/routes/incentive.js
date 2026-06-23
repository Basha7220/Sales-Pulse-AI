const express = require('express');
const router = express.Router();
const { Incentive, User, Target } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { calculateSalespersonMetrics, calculateCommission } = require('../services/kpiService');

// GET /api/incentive
router.get('/', authenticate, async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'salesperson') where.salespersonId = req.user.id;
    const incentives = await Incentive.findAll({
      where,
      include: [{ model: User, as: 'salesperson', attributes: ['id', 'name', 'region', 'team'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json(incentives);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch incentives' });
  }
});

// POST /api/incentive/calculate — recalculate commission for all salespersons
router.post('/calculate', authenticate, authorize('admin', 'regional_manager'), async (req, res) => {
  try {
    const { period, year, month } = req.body;
    const salespersons = await User.findAll({ where: { role: 'salesperson', isActive: true }, attributes: ['id'] });

    const results = await Promise.all(salespersons.map(async (sp) => {
      const metrics = await calculateSalespersonMetrics(sp.id);
      const commission = calculateCommission(metrics.targetAchievement, metrics.revenueGenerated);

      const [incentive, created] = await Incentive.findOrCreate({
        where: { salespersonId: sp.id, period: period || 'monthly', year: year || new Date().getFullYear() },
        defaults: {
          achievementPct: metrics.targetAchievement,
          commissionRate: commission.rate,
          baseAmount: metrics.revenueGenerated,
          commissionAmount: commission.amount,
          status: 'pending',
        },
      });
      if (!created) {
        await incentive.update({
          achievementPct: metrics.targetAchievement,
          commissionRate: commission.rate,
          baseAmount: metrics.revenueGenerated,
          commissionAmount: commission.amount,
        });
      }
      return { salespersonId: sp.id, ...commission };
    }));

    res.json({ message: 'Incentives calculated', results });
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate incentives' });
  }
});

// PUT /api/incentive/:id/approve
router.put('/:id/approve', authenticate, authorize('admin'), async (req, res) => {
  try {
    const incentive = await Incentive.findByPk(req.params.id);
    if (!incentive) return res.status(404).json({ error: 'Incentive not found' });
    await incentive.update({ status: 'approved' });
    res.json(incentive);
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve incentive' });
  }
});

// PUT /api/incentive/:id/pay
router.put('/:id/pay', authenticate, authorize('admin'), async (req, res) => {
  try {
    const incentive = await Incentive.findByPk(req.params.id);
    if (!incentive) return res.status(404).json({ error: 'Incentive not found' });
    await incentive.update({ status: 'paid', paidAt: new Date() });
    res.json(incentive);
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark incentive paid' });
  }
});

module.exports = router;
