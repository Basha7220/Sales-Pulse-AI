const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Lead, User } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const auditMiddleware = require('../middleware/audit');
const { getIO } = require('../socket');
const { Op } = require('sequelize');

// GET /api/leads
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, assignedTo, source, page = 1, limit = 50 } = req.query;
    const where = {};
    if (req.user.role === 'salesperson') where.assignedTo = req.user.id;
    else if (req.user.role === 'regional_manager') where.region = req.user.region;
    if (status) where.status = status;
    if (assignedTo && req.user.role !== 'salesperson') where.assignedTo = assignedTo;
    if (source) where.source = source;

    const { count, rows } = await Lead.findAndCountAll({
      where,
      include: [{ model: User, as: 'assignedSalesperson', attributes: ['id', 'name', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    res.json({ data: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

// POST /api/leads
router.post('/', authenticate, auditMiddleware('CREATE', 'Lead'), [
  body('name').trim().notEmpty(),
  body('email').optional().isEmail(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const prefix = 'LEAD';
    const count = await Lead.count();
    const leadId = `${prefix}-${String(count + 1).padStart(5, '0')}`;
    const lead = await Lead.create({ ...req.body, leadId });

    const io = getIO();
    if (io) io.emit('lead:new', { lead, message: `New lead assigned: ${lead.name}` });

    res.status(201).json(lead);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

// PUT /api/leads/:id — Stage change triggers funnel update
router.put('/:id', authenticate, auditMiddleware('UPDATE', 'Lead'), async (req, res) => {
  try {
    const lead = await Lead.findByPk(req.params.id);
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const oldStatus = lead.status;
    const updates = { ...req.body };

    // Track conversion
    if (req.body.status === 'won' && oldStatus !== 'won') {
      updates.convertedAt = new Date();
    }
    if (req.body.status === 'contacted') {
      updates.lastContactedAt = new Date();
    }

    await lead.update(updates);

    const io = getIO();
    if (io) {
      io.emit('lead:updated', { leadId: lead.id, oldStatus, newStatus: lead.status });
      if (oldStatus !== lead.status) {
        io.emit('funnel:updated', { message: 'Lead stage changed, funnel refreshed' });
      }
    }
    res.json(lead);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

// DELETE /api/leads/:id
router.delete('/:id', authenticate, authorize('admin', 'regional_manager', 'team_lead'), async (req, res) => {
  try {
    const lead = await Lead.findByPk(req.params.id);
    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    await lead.destroy();
    res.json({ message: 'Lead deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

// GET /api/leads/funnel - funnel stage counts
router.get('/funnel', authenticate, async (req, res) => {
  try {
    const { getFunnelData } = require('../services/kpiService');
    const where = req.user.role === 'salesperson' ? { assignedTo: req.user.id } : {};
    const data = await getFunnelData(where);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch funnel' });
  }
});

module.exports = router;
