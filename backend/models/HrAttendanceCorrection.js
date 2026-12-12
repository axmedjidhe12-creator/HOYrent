const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');
const HrAttendance = require('./HrAttendance');

const HrAttendanceCorrection = db.define(
    'HrAttendanceCorrection',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        attendance_id: { type: Sequelize.INTEGER, allowNull: true },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        requested_check_in: { type: Sequelize.STRING(5), allowNull: true },
        requested_check_out: { type: Sequelize.STRING(5), allowNull: true },
        requested_status: enumOf(HrAttendance.STATUSES, null, true),
        reason: { type: Sequelize.TEXT, allowNull: false },
        status: enumOf(['pending', 'approved', 'rejected', 'cancelled'], 'pending'),
        reviewed_by: { type: Sequelize.INTEGER, allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        review_notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_att_corr_employee_idx', fields: ['employee_id'] }] }
);

module.exports = HrAttendanceCorrection;
