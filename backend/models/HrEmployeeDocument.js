const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const DOCUMENT_TYPES = ['contract', 'identification', 'certificate', 'cv', 'leave_support', 'other'];

/** Files are stored outside the public static folder and streamed only through authorised routes. */
const HrEmployeeDocument = db.define(
    'HrEmployeeDocument',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        document_type: enumOf(DOCUMENT_TYPES, 'other'),
        title: { type: Sequelize.STRING, allowNull: false },
        issue_date: { type: Sequelize.DATEONLY, allowNull: true },
        expiry_date: { type: Sequelize.DATEONLY, allowNull: true },
        original_name: { type: Sequelize.STRING, allowNull: false },
        storage_key: { type: Sequelize.STRING, allowNull: false },
        mimetype: { type: Sequelize.STRING, allowNull: true },
        size: { type: Sequelize.INTEGER, allowNull: true },
        visible_to_employee: { type: Sequelize.BOOLEAN, defaultValue: true },
        isRecordArchived: { type: Sequelize.BOOLEAN, defaultValue: false },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_docs_employee_idx', fields: ['employee_id'] }] }
);

HrEmployeeDocument.DOCUMENT_TYPES = DOCUMENT_TYPES;
module.exports = HrEmployeeDocument;
