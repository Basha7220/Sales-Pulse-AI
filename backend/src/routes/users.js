const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { calculateSalespersonMetrics } = require('../services/kpiService');

router.get('/', authenticate, authorize('admin', 'regional_manager', 'team_lead'), async (req, res) => {
  try {
    const where = { isActive: true };
    if (req.user.role === 'regional_manager') where.region = req.user.region;
    if (req.user.role === 'team_lead') where.team = req.user.team;
    const users = await User.findAll({ where });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/:id/performance', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'salesperson' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const metrics = await calculateSalespersonMetrics(req.params.id);
    res.json({ user, metrics });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch performance' });
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password, ...rest } = req.body;
    await user.update(rest);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await user.update({ isActive: false });
    res.json({ message: 'User deactivated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deactivate user' });
  }
});

module.exports = router;
