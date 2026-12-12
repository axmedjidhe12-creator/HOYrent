const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const HrJobVacancy = db.define(
    'HrJobVacancy',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        title: { type: Sequelize.STRING, allowNull: false },
        department_id: { type: Sequelize.INTEGER, allowNull: true },
        position_id: { type: Sequelize.INTEGER, allowNull: true },
        employment_type: { type: Sequelize.STRING(30), allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        requirements: { type: Sequelize.TEXT, allowNull: true },
        openings: { type: Sequelize.INTEGER, defaultValue: 1 },
        deadline: { type: Sequelize.DATEONLY, allowNull: true },
        status: enumOf(['draft', 'open', 'closed', 'filled'], 'draft'),
        ...ownershipColumns(),
    },
    { tableName: 'HrJobVacancies' }
);

module.exports = HrJobVacancy;
