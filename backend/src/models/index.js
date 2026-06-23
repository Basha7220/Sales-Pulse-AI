const { Sequelize } = require('sequelize');
const logger = require('../utils/logger');
const path = require('path');

// Use SQLite for local dev, PostgreSQL when DATABASE_URL is set in production
const isPostgres = process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql');

const sequelize = isPostgres
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      pool: { max: 10, min: 2, acquire: 30000, idle: 10000 },
      dialectOptions: {
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      },
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, '../../salesiq.db'),
      logging: false,
    });


// Import models
const User = require('./User')(sequelize);
const Sale = require('./Sale')(sequelize);
const Lead = require('./Lead')(sequelize);
const Attendance = require('./Attendance')(sequelize);
const Target = require('./Target')(sequelize);
const Customer = require('./Customer')(sequelize);
const AuditLog = require('./AuditLog')(sequelize);
const Incentive = require('./Incentive')(sequelize);
const PerformanceSnapshot = require('./PerformanceSnapshot')(sequelize);

// Associations
User.hasMany(Sale, { foreignKey: 'salespersonId', as: 'sales' });
Sale.belongsTo(User, { foreignKey: 'salespersonId', as: 'salesperson' });

User.hasMany(Lead, { foreignKey: 'assignedTo', as: 'leads' });
Lead.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignedSalesperson' });

User.hasMany(Attendance, { foreignKey: 'userId', as: 'attendances' });
Attendance.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Target, { foreignKey: 'salespersonId', as: 'targets' });
Target.belongsTo(User, { foreignKey: 'salespersonId', as: 'salesperson' });

User.hasMany(Incentive, { foreignKey: 'salespersonId', as: 'incentives' });
Incentive.belongsTo(User, { foreignKey: 'salespersonId', as: 'salesperson' });

User.hasMany(PerformanceSnapshot, { foreignKey: 'salespersonId', as: 'snapshots' });
PerformanceSnapshot.belongsTo(User, { foreignKey: 'salespersonId', as: 'salesperson' });

Sale.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });
Customer.hasMany(Sale, { foreignKey: 'customerId', as: 'sales' });

User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  sequelize,
  User,
  Sale,
  Lead,
  Attendance,
  Target,
  Customer,
  AuditLog,
  Incentive,
  PerformanceSnapshot,
};
