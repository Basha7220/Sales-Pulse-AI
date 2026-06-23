const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Customer', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    email: { type: DataTypes.STRING(150), validate: { isEmail: true } },
    phone: { type: DataTypes.STRING(20) },
    company: { type: DataTypes.STRING(200) },
    region: { type: DataTypes.STRING(100) },
    segment: { type: DataTypes.ENUM('enterprise', 'mid_market', 'smb', 'individual'), defaultValue: 'smb' },
    status: { type: DataTypes.ENUM('active', 'inactive', 'churned', 'returning'), defaultValue: 'active' },
    lifetimeValue: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    totalPurchases: { type: DataTypes.INTEGER, defaultValue: 0 },
    avgPurchaseValue: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    firstPurchaseDate: { type: DataTypes.DATEONLY },
    lastPurchaseDate: { type: DataTypes.DATEONLY },
    satisfactionScore: { type: DataTypes.DECIMAL(3, 1) },
    notes: { type: DataTypes.TEXT },
  });
};
