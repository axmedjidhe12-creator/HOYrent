const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const ATTENDANCE_STATUSES = [
    'present',
    'absent',
    'late',
    'half_day',
    'on_leave',
    'holiday',
    'weekend',
    'off_day',
];

/** One record per employee per working day (unique index enforces no duplicates). */
const HrAttendance = db.define(
    'HrAttendance',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        check_in: { type: Sequelize.STRING(5), allowNull: true },
        check_out: { type: Sequelize.STRING(5), allowNull: true },
        break_minutes: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
        worked_minutes: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
        late_minutes: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 0 },
        status: enumOf(ATTENDANCE_STATUSES, 'present'),
        source: enumOf(['manual', 'bulk', 'self', 'leave', 'correction'], 'manual'),
        leave_request_id: { type: Sequelize.INTEGER, allowNull: true },
        notes: { type: Sequelize.TEXT, allowNull: true },
        recorded_by: { type: Sequelize.INTEGER, allowNull: true },
        ...ownershipColumns(),
    },
    {
        tableName: 'HrAttendances',
        indexes: [
            { name: 'hr_attendance_employee_date_unique', unique: true, fields: ['employee_id', 'date'] },
            { name: 'hr_attendance_date_idx', fields: ['date'] },
        ],
    }
);

HrAttendance.STATUSES = ATTENDANCE_STATUSES;
module.exports = HrAttendance;
