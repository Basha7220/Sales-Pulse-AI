const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const { Sale, Customer, User } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const auditMiddleware = require('../middleware/audit');
const { Op } = require('sequelize');
const { getIO } = require('../socket');
const logger = require('../utils/logger');

// GET /api/sales
router.get('/', authenticate, async (req, res) => {
  try {
    const { startDate, endDate, salespersonId, region, status, page = 1, limit = 50 } = req.query;
    const where = {};

    // RBAC: salesperson sees only their own
    if (req.user.role === 'salesperson') where.salespersonId = req.user.id;
    else if (req.user.role === 'team_lead') where['$salesperson.team$'] = req.user.team;
    else if (req.user.role === 'regional_manager') where.region = req.user.region;
    if (salespersonId && req.user.role !== 'salesperson') where.salespersonId = salespersonId;
    if (region) where.region = region;
    if (status) where.status = status;
    if (startDate && endDate) where.saleDate = { [Op.between]: [startDate, endDate] };

    const { count, rows } = await Sale.findAndCountAll({
      where,
      include: [
        { model: User, as: 'salesperson', attributes: ['id', 'name', 'region', 'team'] },
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'company'] },
      ],
      order: [['saleDate', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });

    res.json({ data: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    logger.error('Sales GET error:', err);
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
});

// POST /api/sales
router.post('/', authenticate, auditMiddleware('CREATE', 'Sale'), [
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be positive'),
  body('saleDate').isDate().withMessage('Valid sale date required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { amount, product, category, region, saleDate, notes, customerId, dealSize } = req.body;
    const salespersonId = req.user.role === 'salesperson' ? req.user.id : req.body.salespersonId;

    const sale = await Sale.create({ salespersonId, customerId, amount, product, category, region, saleDate, notes, dealSize, status: 'completed' });

    // Update customer stats
    if (customerId) await updateCustomerStats(customerId);

    // Emit real-time event
    const io = getIO();
    if (io) io.emit('sale:new', { sale, message: 'New sale recorded' });

    res.status(201).json(sale);
  } catch (err) {
    logger.error('Sale create error:', err);
    res.status(500).json({ error: 'Failed to create sale' });
  }
});

// PUT /api/sales/:id
router.put('/:id', authenticate, authorize('admin', 'regional_manager', 'team_lead'), auditMiddleware('UPDATE', 'Sale'), async (req, res) => {
  try {
    const sale = await Sale.findByPk(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale not found' });
    await sale.update(req.body);
    const io = getIO();
    if (io) io.emit('sale:updated', { saleId: sale.id });
    res.json(sale);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update sale' });
  }
});

// DELETE /api/sales/:id
router.delete('/:id', authenticate, authorize('admin'), auditMiddleware('DELETE', 'Sale'), async (req, res) => {
  try {
    const sale = await Sale.findByPk(req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale not found' });
    await sale.destroy();
    const io = getIO();
    if (io) io.emit('sale:deleted', { saleId: req.params.id });
    res.json({ message: 'Sale deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete sale' });
  }
});

async function updateCustomerStats(customerId) {
  const { fn, col } = require('sequelize');
  const customer = await Customer.findByPk(customerId);
  if (!customer) return;
  const sales = await Sale.findAll({ where: { customerId, status: 'completed' }, raw: true });
  const total = sales.reduce((s, x) => s + parseFloat(x.amount), 0);
  const count = sales.length;
  await customer.update({
    lifetimeValue: total,
    totalPurchases: count,
    avgPurchaseValue: count > 0 ? total / count : 0,
    lastPurchaseDate: sales.sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate))[0]?.saleDate,
    status: count > 1 ? 'returning' : 'active',
  });
}

module.exports = router;
