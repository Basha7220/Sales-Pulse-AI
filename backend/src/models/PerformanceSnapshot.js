const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('PerformanceSnapshot', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    salespersonId: { type: DataTypes.UUID, allowNull: false },
    snapshotDate: { type: DataTypes.DATEONLY, allowNull: false },
    revenueGenerated: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    dealsClosed: { type: DataTypes.INTEGER, defaultValue: 0 },
    leadsAssigned: { type: DataTypes.INTEGER, defaultValue: 0 },
    leadsWon: { type: DataTypes.INTEGER, defaultValue: 0 },
    leadsLost: { type: DataTypes.INTEGER, defaultValue: 0 },
    leadsOpen: { type: DataTypes.INTEGER, defaultValue: 0 },
    conversionRate: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
    avgDealSize: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    avgResponseTimeHours: { type: DataTypes.DECIMAL(8, 2) },
    customerSatisfaction: { type: DataTypes.DECIMAL(3, 1) },
    monthlyGrowthPct: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
    rank: { type: DataTypes.INTEGER },
    targetAchievementPct: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
  }, {
    indexes: [{ unique: true, fields: ['salespersonId', 'snapshotDate'] }],
  });
};
