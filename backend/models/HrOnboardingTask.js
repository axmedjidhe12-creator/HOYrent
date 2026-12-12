const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const HrOnboardingTask = db.define(
    'HrOnboardingTask',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        title: { type: Sequelize.STRING, allowNull: false },
        description: { type: Sequelize.TEXT, allowNull: true },
        due_date: { type: Sequelize.DATEONLY, allowNull: true },
        status: enumOf(['pending', 'done', 'skipped'], 'pending'),
        completed_by: { type: Sequelize.INTEGER, allowNull: true },
        completed_at: { type: Sequelize.DATE, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_onboarding_employee_idx', fields: ['employee_id'] }] }
);

module.exports = HrOnboardingTask;
