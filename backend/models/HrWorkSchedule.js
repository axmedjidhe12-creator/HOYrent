const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

/** work_days: JSON array of ISO weekdays (1 = Monday … 7 = Sunday). Times are HH:MM. */
const HrWorkSchedule = db.define('HrWorkSchedule', {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: Sequelize.STRING, allowNull: false },
    work_days: { type: Sequelize.STRING, allowNull: false, defaultValue: '[1,2,3,4,5]' },
    start_time: { type: Sequelize.STRING(5), allowNull: false, defaultValue: '08:30' },
    end_time: { type: Sequelize.STRING(5), allowNull: false, defaultValue: '17:30' },
    break_minutes: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 60 },
    grace_minutes: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 15 },
    is_default: { type: Sequelize.BOOLEAN, defaultValue: false },
    is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
    ...ownershipColumns(),
});

module.exports = HrWorkSchedule;
