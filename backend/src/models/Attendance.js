const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Attendance', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    checkIn: { type: DataTypes.DATE },
    checkOut: { type: DataTypes.DATE },
    workingHours: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
    status: {
      type: DataTypes.ENUM('present', 'absent', 'half_day', 'leave', 'holiday'),
      defaultValue: 'present',
    },
    leaveType: { type: DataTypes.ENUM('sick', 'casual', 'annual', 'unpaid') },
    notes: { type: DataTypes.TEXT },
    isLate: { type: DataTypes.BOOLEAN, defaultValue: false },
    overtime: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
  }, {
    indexes: [{ unique: true, fields: ['userId', 'date'] }],
  });
};
