const cron = require('node-cron');
const { User, PerformanceSnapshot } = require('../models');
const { calculateSalespersonMetrics, buildLeaderboard } = require('../services/kpiService');
const logger = require('./logger');

function startCronJobs() {
  // Daily performance snapshot at midnight
  cron.schedule('0 0 * * *', async () => {
    logger.info('Running daily performance snapshot...');
    try {
      const salespersons = await User.findAll({ where: { role: 'salesperson', isActive: true }, attributes: ['id'] });
      const today = new Date().toISOString().split('T')[0];

      for (const sp of salespersons) {
        const metrics = await calculateSalespersonMetrics(sp.id);
        await PerformanceSnapshot.upsert({
          salespersonId: sp.id,
          snapshotDate: today,
          revenueGenerated: metrics.revenueGenerated,
          dealsClosed: metrics.dealsClosed,
          leadsAssigned: metrics.leadsAssigned,
          leadsWon: metrics.leadsAssigned - metrics.openOpportunities - metrics.lostOpportunities,
          leadsLost: metrics.lostOpportunities,
          leadsOpen: metrics.openOpportunities,
          conversionRate: metrics.conversionRate,
          avgDealSize: metrics.avgDealSize,
          monthlyGrowthPct: metrics.monthlyGrowth,
          targetAchievementPct: metrics.targetAchievement,
        });
      }

      // Update leaderboard ranks
      const leaderboard = await buildLeaderboard();
      for (const entry of leaderboard) {
        await PerformanceSnapshot.update(
          { rank: entry.rank },
          { where: { salespersonId: entry.id, snapshotDate: today } }
        );
      }

      logger.info(`Daily snapshot complete for ${salespersons.length} salespersons`);
    } catch (err) {
      logger.error('Daily snapshot error:', err);
    }
  });

  // Hourly KPI broadcast via WebSocket
  cron.schedule('0 * * * *', async () => {
    try {
      const { getIO } = require('../socket');
      const { calculateKPIs } = require('../services/kpiService');
      const io = getIO();
      if (io) {
        const kpis = await calculateKPIs();
        io.emit('kpis:refresh', kpis);
      }
    } catch (err) {
      logger.error('KPI broadcast error:', err);
    }
  });

  logger.info('Cron jobs started');
}

module.exports = { startCronJobs };
