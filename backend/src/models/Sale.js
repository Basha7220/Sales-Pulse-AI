const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Sale', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    salespersonId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID },
    amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, validate: { min: 0 } },
    product: { type: DataTypes.STRING(200) },
    category: { type: DataTypes.STRING(100) },
    region: { type: DataTypes.STRING(100) },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'cancelled', 'refunded'),
      defaultValue: 'completed',
    },
    saleDate: { type: DataTypes.DATEONLY, allowNull: false, defaultValue: DataTypes.NOW },
    notes: { type: DataTypes.TEXT },
    dealSize: {
      type: DataTypes.ENUM('small', 'medium', 'large', 'enterprise'),
      defaultValue: 'medium',
    },
    isImported: { type: DataTypes.BOOLEAN, defaultValue: false },
  });
};
