const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('AuditLog', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entity: { type: DataTypes.STRING(50), allowNull: false },
    entityId: { type: DataTypes.STRING(100) },
    oldValue: { type: DataTypes.JSONB },
    newValue: { type: DataTypes.JSONB },
    ipAddress: { type: DataTypes.STRING(45) },
    userAgent: { type: DataTypes.STRING(255) },
    description: { type: DataTypes.TEXT },
  });
};
