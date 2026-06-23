const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Incentive', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    salespersonId: { type: DataTypes.UUID, allowNull: false },
    targetId: { type: DataTypes.UUID },
    period: { type: DataTypes.STRING(20) },
    year: { type: DataTypes.INTEGER },
    achievementPct: { type: DataTypes.DECIMAL(8, 2), defaultValue: 0 },
    commissionRate: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
    baseAmount: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    commissionAmount: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    status: { type: DataTypes.ENUM('pending', 'approved', 'paid'), defaultValue: 'pending' },
    paidAt: { type: DataTypes.DATE },
  });
};
