const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { authenticate } = require('../middleware/auth');
const { calculateKPIs, buildLeaderboard, getRevenueTrend } = require('../services/kpiService');
const { generateInsights } = require('../services/insightService');
const logger = require('../utils/logger');

const reportsDir = path.resolve('reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

// GET /api/reports/pdf
router.get('/pdf', authenticate, async (req, res) => {
  try {
    const filters = buildFilters(req);
    const [kpis, insights, leaderboard, trend] = await Promise.all([
      calculateKPIs(filters),
      generateInsights(filters),
      buildLeaderboard(),
      getRevenueTrend(filters),
    ]);

    const filename = `sales-report-${Date.now()}.pdf`;
    const filepath = path.join(reportsDir, filename);

    await generatePDF(filepath, { kpis, insights, leaderboard, trend });

    res.download(filepath, filename, (err) => {
      if (!err) setTimeout(() => { try { fs.unlinkSync(filepath); } catch(e){} }, 5000);
    });
  } catch (err) {
    logger.error('PDF report error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// GET /api/reports/excel
router.get('/excel', authenticate, async (req, res) => {
  try {
    const filters = buildFilters(req);
    const [kpis, leaderboard, trend] = await Promise.all([
      calculateKPIs(filters),
      buildLeaderboard(),
      getRevenueTrend(filters),
    ]);

    const filename = `sales-report-${Date.now()}.xlsx`;
    const filepath = path.join(reportsDir, filename);

    await generateExcel(filepath, { kpis, leaderboard, trend });

    res.download(filepath, filename, (err) => {
      if (!err) setTimeout(() => { try { fs.unlinkSync(filepath); } catch(e){} }, 5000);
    });
  } catch (err) {
    logger.error('Excel report error:', err);
    res.status(500).json({ error: 'Failed to generate Excel' });
  }
});

// GET /api/reports/csv
router.get('/csv', authenticate, async (req, res) => {
  try {
    const { Sale, User, Customer } = require('../models');
    const { Op } = require('sequelize');
    const filters = buildFilters(req);
    const where = {};
    if (filters.salespersonId) where.salespersonId = filters.salespersonId;
    if (filters.startDate && filters.endDate) where.saleDate = { [Op.between]: [filters.startDate, filters.endDate] };

    const sales = await Sale.findAll({
      where,
      include: [
        { model: User, as: 'salesperson', attributes: ['name', 'region', 'team'] },
        { model: Customer, as: 'customer', attributes: ['name', 'company'] },
      ],
      order: [['saleDate', 'DESC']],
      limit: 10000,
    });

    const rows = [
      ['Sale Date', 'Salesperson', 'Region', 'Team', 'Customer', 'Company', 'Amount', 'Product', 'Category', 'Status'],
      ...sales.map(s => [
        s.saleDate, s.salesperson?.name, s.salesperson?.region, s.salesperson?.team,
        s.customer?.name, s.customer?.company, s.amount, s.product, s.category, s.status,
      ]),
    ];
    const csv = rows.map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="sales-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate CSV' });
  }
});

async function generatePDF(filepath, { kpis, insights, leaderboard, trend }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Header
    doc.rect(0, 0, doc.page.width, 80).fill('#0f172a');
    doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold')
      .text('Sales Analytics Report', 50, 25, { align: 'center' });
    doc.fillColor('#94a3b8').fontSize(10)
      .text(`Generated: ${new Date().toLocaleString()}`, 50, 55, { align: 'center' });

    doc.moveDown(3);

    // KPI Summary
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('KPI Summary', 50, 100);
    doc.moveDown(0.5);

    const kpiData = [
      ['Total Revenue', `$${kpis.totalRevenue.toLocaleString()}`],
      ['Deals Closed', kpis.dealsClosed.toString()],
      ['Conversion Rate', `${kpis.conversionRate}%`],
      ['Target Achievement', `${kpis.targetAchievement}%`],
      ['Avg Deal Size', `$${kpis.avgDealSize.toLocaleString()}`],
      ['Customer Retention', `${kpis.customerRetention}%`],
    ];

    let y = 125;
    kpiData.forEach(([label, value], i) => {
      const x = i % 2 === 0 ? 50 : 310;
      if (i % 2 === 0 && i > 0) y += 50;
      doc.rect(x, y, 240, 40).fill('#f8fafc').stroke('#e2e8f0');
      doc.fillColor('#64748b').fontSize(9).font('Helvetica').text(label, x + 10, y + 8);
      doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text(value, x + 10, y + 20);
    });

    y += 70;

    // Insights
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('AI Insights', 50, y);
    y += 20;
    insights.slice(0, 5).forEach(ins => {
      const color = ins.type === 'positive' ? '#16a34a' : ins.type === 'negative' ? '#dc2626' : '#d97706';
      doc.rect(50, y, 495, 30).fill('#f8fafc').stroke('#e2e8f0');
      doc.circle(65, y + 15, 4).fill(color);
      doc.fillColor('#1e293b').fontSize(10).font('Helvetica').text(ins.message, 80, y + 9, { width: 460 });
      y += 35;
    });

    y += 10;

    // Leaderboard
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('Top Performers', 50, y);
    y += 20;

    // Table header
    doc.rect(50, y, 495, 25).fill('#0f172a');
    doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');
    ['Rank', 'Name', 'Revenue', 'Deals', 'Conversion %', 'Achievement %'].forEach((h, i) => {
      doc.text(h, 50 + [0, 50, 170, 270, 330, 410][i], y + 8);
    });

    y += 25;
    leaderboard.slice(0, 10).forEach((sp, i) => {
      const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
      doc.rect(50, y, 495, 22).fill(bg).stroke('#e2e8f0');
      doc.fillColor('#1e293b').fontSize(9).font('Helvetica');
      doc.text(`#${sp.rank}`, 50, y + 7);
      doc.text(sp.name || '', 100, y + 7);
      doc.text(`$${(sp.revenueGenerated || 0).toLocaleString()}`, 220, y + 7);
      doc.text((sp.dealsClosed || 0).toString(), 320, y + 7);
      doc.text(`${(sp.conversionRate || 0).toFixed(1)}%`, 380, y + 7);
      doc.text(`${(sp.targetAchievement || 0).toFixed(1)}%`, 460, y + 7);
      y += 22;
    });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

async function generateExcel(filepath, { kpis, leaderboard, trend }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sales Analytics Platform';
  workbook.created = new Date();

  // KPIs sheet
  const kpiSheet = workbook.addWorksheet('KPI Summary');
  kpiSheet.columns = [
    { header: 'Metric', key: 'metric', width: 30 },
    { header: 'Value', key: 'value', width: 20 },
  ];
  kpiSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  kpiSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };

  const kpiRows = [
    { metric: 'Total Revenue', value: kpis.totalRevenue },
    { metric: 'Deals Closed', value: kpis.dealsClosed },
    { metric: 'Conversion Rate (%)', value: kpis.conversionRate },
    { metric: 'Target Achievement (%)', value: kpis.targetAchievement },
    { metric: 'Avg Deal Size', value: kpis.avgDealSize },
    { metric: 'Customer Retention (%)', value: kpis.customerRetention },
    { metric: 'Churn Rate (%)', value: kpis.churnRate },
    { metric: 'Total Customers', value: kpis.totalCustomers },
    { metric: 'Total Leads', value: kpis.totalLeads },
    { metric: 'Won Leads', value: kpis.wonLeads },
    { metric: 'Lost Leads', value: kpis.lostLeads },
  ];
  kpiRows.forEach(r => kpiSheet.addRow(r));

  // Leaderboard sheet
  const lbSheet = workbook.addWorksheet('Leaderboard');
  lbSheet.columns = [
    { header: 'Rank', key: 'rank', width: 8 },
    { header: 'Name', key: 'name', width: 25 },
    { header: 'Revenue', key: 'revenueGenerated', width: 18 },
    { header: 'Deals', key: 'dealsClosed', width: 10 },
    { header: 'Conversion %', key: 'conversionRate', width: 16 },
    { header: 'Target Achievement %', key: 'targetAchievement', width: 22 },
    { header: 'Region', key: 'region', width: 18 },
  ];
  lbSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  lbSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  leaderboard.forEach(sp => lbSheet.addRow(sp));

  // Revenue trend sheet
  const trendSheet = workbook.addWorksheet('Revenue Trend');
  trendSheet.columns = [
    { header: 'Month', key: 'label', width: 15 },
    { header: 'Revenue', key: 'revenue', width: 18 },
  ];
  trendSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  trendSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  trend.forEach(t => trendSheet.addRow(t));

  await workbook.xlsx.writeFile(filepath);
}

function buildFilters(req) {
  const filters = {};
  if (req.user.role === 'salesperson') filters.salespersonId = req.user.id;
  else if (req.user.role === 'regional_manager') filters.region = req.user.region;
  if (req.query.salespersonId && req.user.role !== 'salesperson') filters.salespersonId = req.query.salespersonId;
  if (req.query.startDate) filters.startDate = req.query.startDate;
  if (req.query.endDate) filters.endDate = req.query.endDate;
  return filters;
}

module.exports = router;
