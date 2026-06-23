const { Sale, Lead, Customer, User, Target } = require('../models');
const { Op, fn, col } = require('sequelize');

/**
 * Generate plain-English AI insights from live DB data.
 */
async function generateInsights(filters = {}) {
  const insights = [];
  const now = new Date();
  const curMonth = now.getMonth() + 1;
  const curYear = now.getFullYear();
  const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
  const prevYear = curMonth === 1 ? curYear - 1 : curYear;

  // Revenue insight
  const [curRev, prevRev] = await Promise.all([
    Sale.findOne({
      where: { status: 'completed', saleDate: { [Op.gte]: new Date(curYear, curMonth - 1, 1) } },
      attributes: [[fn('SUM', col('amount')), 'total']],
      raw: true,
    }),
    Sale.findOne({
      where: {
        status: 'completed',
        saleDate: {
          [Op.gte]: new Date(prevYear, prevMonth - 1, 1),
          [Op.lt]: new Date(curYear, curMonth - 1, 1),
        },
      },
      attributes: [[fn('SUM', col('amount')), 'total']],
      raw: true,
    }),
  ]);

  const curRevVal = parseFloat(curRev?.total || 0);
  const prevRevVal = parseFloat(prevRev?.total || 0);
  if (prevRevVal > 0) {
    const revChange = ((curRevVal - prevRevVal) / prevRevVal) * 100;
    insights.push({
      type: revChange >= 0 ? 'positive' : 'negative',
      category: 'revenue',
      message: `Revenue ${revChange >= 0 ? 'increased' : 'decreased'} by ${Math.abs(revChange).toFixed(1)}% compared to last month.`,
      value: revChange.toFixed(1),
    });
  }

  // Conversion insight
  const [curConv, prevConv] = await Promise.all([
    Lead.count({ where: { status: 'won', updatedAt: { [Op.gte]: new Date(curYear, curMonth - 1, 1) } } }),
    Lead.count({ where: { status: 'won', updatedAt: { [Op.gte]: new Date(prevYear, prevMonth - 1, 1), [Op.lt]: new Date(curYear, curMonth - 1, 1) } } }),
  ]);
  const [curLeads, prevLeads] = await Promise.all([
    Lead.count({ where: { createdAt: { [Op.gte]: new Date(curYear, curMonth - 1, 1) } } }),
    Lead.count({ where: { createdAt: { [Op.gte]: new Date(prevYear, prevMonth - 1, 1), [Op.lt]: new Date(curYear, curMonth - 1, 1) } } }),
  ]);
  const curConvRate = curLeads > 0 ? (curConv / curLeads) * 100 : 0;
  const prevConvRate = prevLeads > 0 ? (prevConv / prevLeads) * 100 : 0;
  if (prevConvRate > 0) {
    const convChange = curConvRate - prevConvRate;
    insights.push({
      type: convChange >= 0 ? 'positive' : 'negative',
      category: 'conversion',
      message: `Conversion rate ${convChange >= 0 ? 'improved' : 'dropped'} by ${Math.abs(convChange).toFixed(1)}% this month.`,
      value: convChange.toFixed(1),
    });
  }

  // Top region insight
  const regionSales = await Sale.findAll({
    where: { status: 'completed', saleDate: { [Op.gte]: new Date(curYear, curMonth - 1, 1) } },
    attributes: ['region', [fn('SUM', col('amount')), 'total']],
    group: ['region'],
    order: [[fn('SUM', col('amount')), 'DESC']],
    limit: 1,
    raw: true,
  });
  if (regionSales.length > 0 && regionSales[0].region) {
    insights.push({
      type: 'info',
      category: 'region',
      message: `${regionSales[0].region} region generated the highest sales this month (${parseFloat(regionSales[0].total).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}).`,
      value: parseFloat(regionSales[0].total).toFixed(2),
    });
  }

  // Top performer insight
  const topPerformer = await Sale.findAll({
    where: { status: 'completed', saleDate: { [Op.gte]: new Date(curYear, curMonth - 1, 1) } },
    attributes: ['salespersonId', [fn('SUM', col('amount')), 'total']],
    group: ['salespersonId'],
    order: [[fn('SUM', col('amount')), 'DESC']],
    limit: 1,
    raw: true,
    include: [],
  });
  if (topPerformer.length > 0) {
    const sp = await User.findByPk(topPerformer[0].salespersonId);
    const target = await Target.findOne({
      where: { salespersonId: topPerformer[0].salespersonId, period: 'monthly', month: curMonth, year: curYear },
      raw: true,
    });
    if (sp && target) {
      const ach = ((parseFloat(topPerformer[0].total) / parseFloat(target.targetRevenue)) * 100 - 100).toFixed(0);
      if (ach > 0) {
        insights.push({
          type: 'positive',
          category: 'performer',
          message: `${sp.name} exceeded their target by ${ach}% this month.`,
          value: ach,
        });
      }
    } else if (sp) {
      insights.push({
        type: 'positive',
        category: 'performer',
        message: `${sp.name} is the top performer this month with ${parseFloat(topPerformer[0].total).toLocaleString('en-US', { style: 'currency', currency: 'USD' })} in revenue.`,
        value: parseFloat(topPerformer[0].total).toFixed(2),
      });
    }
  }

  // Churned customers
  const churned = await Customer.count({ where: { status: 'churned' } });
  const total = await Customer.count();
  if (churned > 0) {
    insights.push({
      type: 'warning',
      category: 'churn',
      message: `${churned} customer${churned > 1 ? 's' : ''} (${((churned / total) * 100).toFixed(1)}%) have churned. Consider retention actions.`,
      value: churned,
    });
  }

  // Open leads aging
  const agingLeads = await Lead.count({
    where: {
      status: { [Op.notIn]: ['won', 'lost'] },
      createdAt: { [Op.lt]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    },
  });
  if (agingLeads > 0) {
    insights.push({
      type: 'warning',
      category: 'leads',
      message: `${agingLeads} lead${agingLeads > 1 ? 's are' : ' is'} older than 30 days without resolution. Review pipeline.`,
      value: agingLeads,
    });
  }

  return insights;
}

module.exports = { generateInsights };
