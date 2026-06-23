require('dotenv').config();
const { sequelize } = require('../models');
const logger = require('./logger');

async function migrate() {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established');
    await sequelize.sync({ alter: true });
    logger.info('✅ Database migrated successfully');
    process.exit(0);
  } catch (err) {
    logger.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
