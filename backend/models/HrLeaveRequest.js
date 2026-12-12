const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const LEAVE_STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'cancelled'];

const HrLeaveRequest = db.define(
    'HrLeaveRequest',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        leave_type_id: { type: Sequelize.INTEGER, allowNull: false },
        start_date: { type: Sequelize.DATEONLY, allowNull: false },
        end_date: { type: Sequelize.DATEONLY, allowNull: false },
        days: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
        reason: { type: Sequelize.TEXT, allowNull: true },
        document_id: { type: Sequelize.INTEGER, allowNull: true },
        status: enumOf(LEAVE_STATUSES, 'pending'),
        reviewer_id: { type: Sequelize.INTEGER, allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        review_comments: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_leave_req_employee_idx', fields: ['employee_id'] },
            { name: 'hr_leave_req_dates_idx', fields: ['start_date', 'end_date'] },
        ],
    }
);

HrLeaveRequest.STATUSES = LEAVE_STATUSES;
module.exports = HrLeaveRequest;
