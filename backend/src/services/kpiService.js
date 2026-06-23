const { sequelize, Sale, Lead, Target, Customer, User, PerformanceSnapshot } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

/**
 * Calculate all KPIs from the database.
 * @param {object} filters - { startDate, endDate, salespersonId, region }
 */
async function calculateKPIs(filters = {}) {
  const where = buildSaleWhere(filters);
  const leadWhere = buildLeadWhere(filters);

  // Revenue
  const revenueResult = await Sale.findOne({
    where: { ...where, status: 'completed' },
    attributes: [[fn('SUM', col('amount')), 'total']],
    raw: true,
  });
  const totalRevenue = parseFloat(revenueResult?.total || 0);

  // Deals closed
  const dealsClosed = await Sale.count({ where: { ...where, status: 'completed' } });

  // Leads
  const totalLeads = await Lead.count({ where: leadWhere });
  const wonLeads = await Lead.count({ where: { ...leadWhere, status: 'won' } });
  const lostLeads = await Lead.count({ where: { ...leadWhere, status: 'lost' } });

  const conversionRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0;
  const avgDealSize = dealsClosed > 0 ? totalRevenue / dealsClosed : 0;

  // Target achievement
  const targets = await Target.findAll({
    where: buildTargetWhere(filters),
    raw: true,
  });
  const totalTarget = targets.reduce((s, t) => s + parseFloat(t.targetRevenue || 0), 0);
  const targetAchievement = totalTarget > 0 ? (totalRevenue / totalTarget) * 100 : 0;

  // Customer retention
  const totalCustomers = await Customer.count();
  const returningCustomers = await Customer.count({ where: { status: 'returning' } });
  const customerRetention = totalCustomers > 0 ? (returningCustomers / totalCustomers) * 100 : 0;

  // Customer churn
  const churnedCustomers = await Customer.count({ where: { status: 'churned' } });
  const churnRate = totalCustomers > 0 ? (churnedCustomers / totalCustomers) * 100 : 0;

  // Revenue trend (last 12 months)
  const revenueTrend = await getRevenueTrend(filters);

  // Funnel stages
  const funnelData = await getFunnelData(leadWhere);

  return {
    totalRevenue,
    dealsClosed,
    totalLeads,
    wonLeads,
    lostLeads,
    openLeads: totalLeads - wonLeads - lostLeads,
    conversionRate: parseFloat(conversionRate.toFixed(2)),
    avgDealSize: parseFloat(avgDealSize.toFixed(2)),
    targetAchievement: parseFloat(targetAchievement.toFixed(2)),
    totalTarget,
    customerRetention: parseFloat(customerRetention.toFixed(2)),
    churnRate: parseFloat(churnRate.toFixed(2)),
    totalCustomers,
    returningCustomers,
    revenueTrend,
    funnelData,
  };
}

async function calculateSalespersonMetrics(salespersonId) {
  const filters = { salespersonId };
  const saleWhere = { salespersonId, status: 'completed' };
  const leadWhere = { assignedTo: salespersonId };

  const revenueResult = await Sale.findOne({
    where: saleWhere,
    attributes: [[fn('SUM', col('amount')), 'total']],
    raw: true,
  });
  const revenue = parseFloat(revenueResult?.total || 0);
  const dealsClosed = await Sale.count({ where: saleWhere });

  const totalLeads = await Lead.count({ where: leadWhere });
  const wonLeads = await Lead.count({ where: { ...leadWhere, status: 'won' } });
  const lostLeads = await Lead.count({ where: { ...leadWhere, status: 'lost' } });
  const openLeads = totalLeads - wonLeads - lostLeads;

  const conversionRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0;
  const avgDealSize = dealsClosed > 0 ? revenue / dealsClosed : 0;

  // Monthly growth
  const now = new Date();
  const currentMonthRevenue = await Sale.findOne({
    where: {
      salespersonId,
      status: 'completed',
      saleDate: {
        [Op.gte]: new Date(now.getFullYear(), now.getMonth(), 1),
        [Op.lte]: now,
      },
    },
    attributes: [[fn('SUM', col('amount')), 'total']],
    raw: true,
  });
  const prevMonthRevenue = await Sale.findOne({
    where: {
      salespersonId,
      status: 'completed',
      saleDate: {
        [Op.gte]: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        [Op.lt]: new Date(now.getFullYear(), now.getMonth(), 1),
      },
    },
    attributes: [[fn('SUM', col('amount')), 'total']],
    raw: true,
  });
  const curRev = parseFloat(currentMonthRevenue?.total || 0);
  const prevRev = parseFloat(prevMonthRevenue?.total || 0);
  const monthlyGrowth = prevRev > 0 ? ((curRev - prevRev) / prevRev) * 100 : 0;

  // Target achievement
  const target = await Target.findOne({
    where: {
      salespersonId,
      period: 'monthly',
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    },
    raw: true,
  });
  const targetRevenue = parseFloat(target?.targetRevenue || 0);
  const targetAchievement = targetRevenue > 0 ? (revenue / targetRevenue) * 100 : 0;

  // Commission
  const commission = calculateCommission(targetAchievement, revenue);

  return {
    salespersonId,
    revenueGenerated: parseFloat(revenue.toFixed(2)),
    dealsClosed,
    openOpportunities: openLeads,
    lostOpportunities: lostLeads,
    leadsAssigned: totalLeads,
    conversionRate: parseFloat(conversionRate.toFixed(2)),
    avgDealSize: parseFloat(avgDealSize.toFixed(2)),
    monthlyGrowth: parseFloat(monthlyGrowth.toFixed(2)),
    targetRevenue,
    targetAchievement: parseFloat(targetAchievement.toFixed(2)),
    commission,
  };
}

function calculateCommission(achievementPct, revenue) {
  let rate = 0;
  if (achievementPct >= 100) rate = 0.10;
  else if (achievementPct >= 80) rate = 0.05;
  else if (achievementPct >= 50) rate = 0.02;
  return {
    rate: rate * 100,
    amount: parseFloat((revenue * rate).toFixed(2)),
    tier: achievementPct >= 100 ? 'platinum' : achievementPct >= 80 ? 'gold' : achievementPct >= 50 ? 'silver' : 'none',
  };
}

async function getRevenueTrend(filters = {}) {
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }

  const results = await Promise.all(
    months.map(async ({ year, month }) => {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);
      const where = { status: 'completed', saleDate: { [Op.between]: [start, end] } };
      if (filters.salespersonId) where.salespersonId = filters.salespersonId;
      if (filters.region) where.region = filters.region;

      const r = await Sale.findOne({
        where,
        attributes: [[fn('SUM', col('amount')), 'total']],
        raw: true,
      });
      return {
        label: `${year}-${String(month).padStart(2, '0')}`,
        revenue: parseFloat(r?.total || 0),
        month,
        year,
      };
    })
  );
  return results;
}

async function getFunnelData(leadWhere = {}) {
  const stages = ['new', 'contacted', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiation', 'won', 'lost'];
  const counts = await Promise.all(
    stages.map(async (status) => {
      const count = await Lead.count({ where: { ...leadWhere, status } });
      return { stage: status, count };
    })
  );
  return counts;
}

async function buildLeaderboard() {
  const users = await User.findAll({
    where: { role: 'salesperson', isActive: true },
    attributes: ['id', 'name', 'region', 'team', 'avatar'],
    raw: true,
  });

  const metrics = await Promise.all(
    users.map(async (u) => {
      const m = await calculateSalespersonMetrics(u.id);
      const customerCount = await Sale.count({
        where: { salespersonId: u.id, status: 'completed' },
        distinct: true,
        col: 'customerId',
      });
      return { ...u, ...m, customerCount };
    })
  );

  // Composite score ranking
  metrics.sort((a, b) => {
    const scoreA = (a.revenueGenerated * 0.4) + (a.conversionRate * 100 * 0.3) + (a.targetAchievement * 50 * 0.3);
    const scoreB = (b.revenueGenerated * 0.4) + (b.conversionRate * 100 * 0.3) + (b.targetAchievement * 50 * 0.3);
    return scoreB - scoreA;
  });

  return metrics.map((m, i) => ({ ...m, rank: i + 1 }));
}

function buildSaleWhere(filters) {
  const where = {};
  if (filters.salespersonId) where.salespersonId = filters.salespersonId;
  if (filters.region) where.region = filters.region;
  if (filters.startDate && filters.endDate) {
    where.saleDate = { [Op.between]: [filters.startDate, filters.endDate] };
  }
  return where;
}

function buildLeadWhere(filters) {
  const where = {};
  if (filters.salespersonId) where.assignedTo = filters.salespersonId;
  if (filters.region) where.region = filters.region;
  return where;
}

function buildTargetWhere(filters) {
  const where = {};
  if (filters.salespersonId) where.salespersonId = filters.salespersonId;
  return where;
}

module.exports = {
  calculateKPIs,
  calculateSalespersonMetrics,
  calculateCommission,
  buildLeaderboard,
  getRevenueTrend,
  getFunnelData,
};
