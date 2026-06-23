const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const xlsx = require('xlsx');
const { authenticate, authorize } = require('../middleware/auth');
const { Sale, Lead, Customer, User } = require('../models');
const { getIO } = require('../socket');
const logger = require('../utils/logger');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.csv', '.xlsx', '.xls'];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
  else cb(new Error('Only CSV and Excel files allowed'), false);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

function parseFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    return parse(content, { columns: true, skip_empty_lines: true, trim: true });
  } else {
    const wb = xlsx.readFile(filePath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    return xlsx.utils.sheet_to_json(ws, { defval: '' });
  }
}

function validateColumns(rows, required) {
  if (!rows.length) throw new Error('File is empty');
  const cols = Object.keys(rows[0]).map(k => k.toLowerCase().trim());
  const missing = required.filter(r => !cols.includes(r.toLowerCase()));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`);
}

function cleanRows(rows) {
  return rows.filter(r => Object.values(r).some(v => v !== '' && v !== null && v !== undefined));
}

function deduplicateByKey(rows, key) {
  const seen = new Set();
  return rows.filter(r => {
    const val = r[key];
    if (!val || seen.has(val)) return false;
    seen.add(val);
    return true;
  });
}

// POST /api/upload/sales
router.post('/sales', authenticate, authorize('admin', 'regional_manager'), upload.single('file'), async (req, res) => {
  const filePath = req.file?.path;
  try {
    let rows = parseFile(filePath);
    validateColumns(rows, ['amount', 'saledate']);
    rows = cleanRows(rows);

    const results = { imported: 0, skipped: 0, errors: [] };
    for (const row of rows) {
      try {
        const normalized = normalizeKeys(row);
        const amount = parseFloat(normalized.amount);
        if (isNaN(amount) || amount < 0) { results.skipped++; continue; }

        // Find or assign salesperson
        let salespersonId = normalized.salespersonid;
        if (!salespersonId && normalized.salesperson) {
          const sp = await User.findOne({ where: { name: normalized.salesperson }, attributes: ['id'] });
          salespersonId = sp?.id;
        }
        if (!salespersonId) salespersonId = req.user.id;

        // Find or create customer
        let customerId = null;
        if (normalized.customer || normalized.customername) {
          const customerName = normalized.customer || normalized.customername;
          const [customer] = await Customer.findOrCreate({
            where: { name: customerName },
            defaults: { name: customerName, company: normalized.company },
          });
          customerId = customer.id;
        }

        await Sale.create({
          salespersonId,
          customerId,
          amount,
          product: normalized.product,
          category: normalized.category,
          region: normalized.region,
          saleDate: normalized.saledate || normalized.date || new Date(),
          notes: normalized.notes,
          status: normalized.status || 'completed',
          isImported: true,
        });
        results.imported++;
      } catch (e) {
        results.errors.push({ row: JSON.stringify(row), error: e.message });
        results.skipped++;
      }
    }

    fs.unlinkSync(filePath);
    const io = getIO();
    if (io) io.emit('data:imported', { type: 'sales', ...results });
    res.json({ message: 'Sales imported', ...results });
  } catch (err) {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    logger.error('Sales import error:', err);
    res.status(400).json({ error: err.message });
  }
});

// POST /api/upload/leads
router.post('/leads', authenticate, authorize('admin', 'regional_manager'), upload.single('file'), async (req, res) => {
  const filePath = req.file?.path;
  try {
    let rows = parseFile(filePath);
    validateColumns(rows, ['name']);
    rows = cleanRows(rows);

    const results = { imported: 0, skipped: 0, errors: [] };
    let count = await Lead.count();

    for (const row of rows) {
      try {
        const normalized = normalizeKeys(row);
        if (!normalized.name) { results.skipped++; continue; }

        let assignedTo = normalized.assignedto;
        if (!assignedTo && normalized.salesperson) {
          const sp = await User.findOne({ where: { name: normalized.salesperson }, attributes: ['id'] });
          assignedTo = sp?.id;
        }

        count++;
        const leadId = `LEAD-${String(count).padStart(5, '0')}`;

        await Lead.create({
          leadId,
          name: normalized.name,
          email: normalized.email,
          phone: normalized.phone,
          company: normalized.company,
          source: normalized.source || 'other',
          status: normalized.status || 'new',
          assignedTo,
          estimatedValue: parseFloat(normalized.estimatedvalue || normalized.value || 0),
          region: normalized.region,
          notes: normalized.notes,
        });
        results.imported++;
      } catch (e) {
        results.errors.push({ row: JSON.stringify(row), error: e.message });
        results.skipped++;
      }
    }

    fs.unlinkSync(filePath);
    const io = getIO();
    if (io) io.emit('data:imported', { type: 'leads', ...results });
    res.json({ message: 'Leads imported', ...results });
  } catch (err) {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.status(400).json({ error: err.message });
  }
});

function normalizeKeys(obj) {
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k.toLowerCase().replace(/\s+/g, '').replace(/_/g, '')] = typeof v === 'string' ? v.trim() : v;
  }
  return result;
}

module.exports = router;
