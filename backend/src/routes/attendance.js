const express = require('express');
const router = express.Router();
const { Attendance, User } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const auditMiddleware = require('../middleware/audit');
const { Op } = require('sequelize');

// Check-in
router.post('/checkin', authenticate, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const existing = await Attendance.findOne({ where: { userId: req.user.id, date: today } });
    if (existing && existing.checkIn) return res.status(400).json({ error: 'Already checked in today' });

    const checkIn = new Date();
    const nineAM = new Date(); nineAM.setHours(9, 0, 0, 0);
    const isLate = checkIn > nineAM;

    if (existing) {
      await existing.update({ checkIn, status: 'present', isLate });
      return res.json(existing);
    }

    const attendance = await Attendance.create({
      userId: req.user.id,
      date: today,
      checkIn,
      status: 'present',
      isLate,
    });
    res.status(201).json(attendance);
  } catch (err) {
    res.status(500).json({ error: 'Check-in failed' });
  }
});

// Check-out
router.post('/checkout', authenticate, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const attendance = await Attendance.findOne({ where: { userId: req.user.id, date: today } });
    if (!attendance || !attendance.checkIn) return res.status(400).json({ error: 'No check-in found for today' });
    if (attendance.checkOut) return res.status(400).json({ error: 'Already checked out' });

    const checkOut = new Date();
    const workingHours = (checkOut - new Date(attendance.checkIn)) / (1000 * 60 * 60);
    const standardHours = 8;
    const overtime = Math.max(0, workingHours - standardHours);

    await attendance.update({ checkOut, workingHours: parseFloat(workingHours.toFixed(2)), overtime: parseFloat(overtime.toFixed(2)) });
    res.json(attendance);
  } catch (err) {
    res.status(500).json({ error: 'Check-out failed' });
  }
});

// GET /api/attendance - list
router.get('/', authenticate, async (req, res) => {
  try {
    const { userId, startDate, endDate, status, page = 1, limit = 50 } = req.query;
    const where = {};
    if (req.user.role === 'salesperson') where.userId = req.user.id;
    else if (userId) where.userId = userId;
    if (status) where.status = status;
    if (startDate && endDate) where.date = { [Op.between]: [startDate, endDate] };

    const { count, rows } = await Attendance.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'team', 'region'] }],
      order: [['date', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    res.json({ data: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
});

// POST /api/attendance - mark leave / admin entry
router.post('/', authenticate, authorize('admin', 'regional_manager', 'team_lead'), auditMiddleware('CREATE', 'Attendance'), async (req, res) => {
  try {
    const { userId, date, status, leaveType, notes } = req.body;
    const existing = await Attendance.findOne({ where: { userId, date } });
    if (existing) {
      await existing.update({ status, leaveType, notes });
      return res.json(existing);
    }
    const attendance = await Attendance.create({ userId, date, status, leaveType, notes });
    res.status(201).json(attendance);
  } catch (err) {
    res.status(500).json({ error: 'Failed to record attendance' });
  }
});

// GET /api/attendance/report/:userId - productivity report
router.get('/report/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.role === 'salesperson' && req.user.id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const records = await Attendance.findAll({
      where: { userId },
      order: [['date', 'DESC']],
      limit: 90,
    });
    const totalDays = records.length;
    const presentDays = records.filter(r => r.status === 'present').length;
    const leaveDays = records.filter(r => r.status === 'leave').length;
    const halfDays = records.filter(r => r.status === 'half_day').length;
    const lateDays = records.filter(r => r.isLate).length;
    const totalHours = records.reduce((s, r) => s + parseFloat(r.workingHours || 0), 0);
    const totalOvertime = records.reduce((s, r) => s + parseFloat(r.overtime || 0), 0);
    const avgHoursPerDay = presentDays > 0 ? totalHours / presentDays : 0;

    res.json({
      userId,
      totalDays,
      presentDays,
      leaveDays,
      halfDays,
      lateDays,
      absenceDays: totalDays - presentDays - leaveDays - halfDays,
      totalHours: parseFloat(totalHours.toFixed(2)),
      totalOvertime: parseFloat(totalOvertime.toFixed(2)),
      avgHoursPerDay: parseFloat(avgHoursPerDay.toFixed(2)),
      attendanceRate: totalDays > 0 ? parseFloat(((presentDays / totalDays) * 100).toFixed(1)) : 0,
      records,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;
