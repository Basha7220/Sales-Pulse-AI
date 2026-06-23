const express = require('express');
const router = express.Router();
const { Target, User, Sale } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const auditMiddleware = require('../middleware/audit');
const { getIO } = require('../socket');
const { Op } = require('sequelize');
const { calculateCommission } = require('../services/kpiService');

// GET /api/targets
router.get('/', authenticate, async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'salesperson') where.salespersonId = req.user.id;
    const targets = await Target.findAll({
      where,
      include: [{ model: User, as: 'salesperson', attributes: ['id', 'name', 'region', 'team'] }],
      order: [['year', 'DESC'], ['month', 'DESC']],
    });
    // Recalculate achievement for each target
    const enriched = await Promise.all(targets.map(async (t) => {
      const rev = await Sale.findOne({
        where: { salespersonId: t.salespersonId, status: 'completed' },
        attributes: [[require('sequelize').fn('SUM', require('sequelize').col('amount')), 'total']],
        raw: true,
      });
      const achieved = parseFloat(rev?.total || 0);
      const pct = t.targetRevenue > 0 ? (achieved / t.targetRevenue) * 100 : 0;
      return { ...t.toJSON(), achievedRevenue: achieved, achievementPct: parseFloat(pct.toFixed(2)), commission: calculateCommission(pct, achieved) };
    }));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch targets' });
  }
});

// POST /api/targets
router.post('/', authenticate, authorize('admin', 'regional_manager', 'team_lead'), auditMiddleware('CREATE', 'Target'), async (req, res) => {
  try {
    const target = await Target.create(req.body);
    const io = getIO();
    if (io) io.emit('target:updated', { message: 'New target set' });
    res.status(201).json(target);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create target' });
  }
});

// PUT /api/targets/:id
router.put('/:id', authenticate, authorize('admin', 'regional_manager', 'team_lead'), auditMiddleware('UPDATE', 'Target'), async (req, res) => {
  try {
    const target = await Target.findByPk(req.params.id);
    if (!target) return res.status(404).json({ error: 'Target not found' });
    await target.update(req.body);
    const io = getIO();
    if (io) io.emit('target:updated', { targetId: target.id, message: 'Target updated — recalculating KPIs' });
    res.json(target);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update target' });
  }
});

// DELETE /api/targets/:id
router.delete('/:id', authenticate, authorize('admin'), auditMiddleware('DELETE', 'Target'), async (req, res) => {
  try {
    const target = await Target.findByPk(req.params.id);
    if (!target) return res.status(404).json({ error: 'Target not found' });
    await target.destroy();
    res.json({ message: 'Target deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete target' });
  }
});

module.exports = router;
