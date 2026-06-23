const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Target', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    salespersonId: { type: DataTypes.UUID, allowNull: false },
    targetRevenue: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    achievedRevenue: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    period: { type: DataTypes.ENUM('monthly', 'quarterly', 'yearly'), defaultValue: 'monthly' },
    month: { type: DataTypes.INTEGER, validate: { min: 1, max: 12 } },
    quarter: { type: DataTypes.INTEGER, validate: { min: 1, max: 4 } },
    year: { type: DataTypes.INTEGER, allowNull: false },
    achievementPct: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
    status: { type: DataTypes.ENUM('active', 'completed', 'missed'), defaultValue: 'active' },
    notes: { type: DataTypes.TEXT },
  });
};
