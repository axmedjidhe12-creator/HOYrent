const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const APPLICATION_STATUSES = ['applied', 'screening', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];

/** Candidate + application in one record (proportionate to HooyRent's needs). */
const HrJobApplication = db.define(
    'HrJobApplication',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        vacancy_id: { type: Sequelize.INTEGER, allowNull: false },
        first_name: { type: Sequelize.STRING, allowNull: false },
        last_name: { type: Sequelize.STRING, allowNull: false },
        email: { type: Sequelize.STRING, allowNull: true },
        phone: { type: Sequelize.STRING, allowNull: true },
        source: { type: Sequelize.STRING, allowNull: true },
        cover_note: { type: Sequelize.TEXT, allowNull: true },
        cv_storage_key: { type: Sequelize.STRING, allowNull: true },
        cv_original_name: { type: Sequelize.STRING, allowNull: true },
        cv_mimetype: { type: Sequelize.STRING, allowNull: true },
        status: enumOf(APPLICATION_STATUSES, 'applied'),
        interview_at: { type: Sequelize.DATE, allowNull: true },
        interview_notes: { type: Sequelize.TEXT, allowNull: true },
        decision_notes: { type: Sequelize.TEXT, allowNull: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_job_app_vacancy_idx', fields: ['vacancy_id'] }] }
);

HrJobApplication.STATUSES = APPLICATION_STATUSES;
module.exports = HrJobApplication;
