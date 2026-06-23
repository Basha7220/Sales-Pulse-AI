const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Lead', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    leadId: { type: DataTypes.STRING(50), unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    email: { type: DataTypes.STRING(150), validate: { isEmail: true } },
    phone: { type: DataTypes.STRING(20) },
    company: { type: DataTypes.STRING(200) },
    source: {
      type: DataTypes.ENUM('website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'trade_show', 'other'),
      defaultValue: 'website',
    },
    status: {
      type: DataTypes.ENUM('new', 'contacted', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiation', 'won', 'lost'),
      defaultValue: 'new',
    },
    assignedTo: { type: DataTypes.UUID },
    estimatedValue: { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
    region: { type: DataTypes.STRING(100) },
    notes: { type: DataTypes.TEXT },
    lostReason: { type: DataTypes.STRING(500) },
    convertedAt: { type: DataTypes.DATE },
    lastContactedAt: { type: DataTypes.DATE },
    expectedCloseDate: { type: DataTypes.DATEONLY },
    priority: { type: DataTypes.ENUM('low', 'medium', 'high'), defaultValue: 'medium' },
  });
};
