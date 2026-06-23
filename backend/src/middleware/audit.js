const { AuditLog } = require('../models');
const logger = require('../utils/logger');

const auditMiddleware = (action, entity) => async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = async (data) => {
    if (res.statusCode < 400 && req.user) {
      try {
        await AuditLog.create({
          userId: req.user.id,
          action,
          entity,
          entityId: data?.id || req.params?.id,
          newValue: req.body,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          description: `${action} on ${entity}`,
        });
      } catch (e) {
        logger.error('Audit log error:', e.message);
      }
    }
    return originalJson(data);
  };
  next();
};

module.exports = auditMiddleware;
