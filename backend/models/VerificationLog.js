const db = require('../database')
const Sequelize = require('sequelize')

const VerificationLog = db.define('VerificationLog', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   entity_type: {
      type: Sequelize.ENUM("landlord", "property"),
      allowNull: false,
   },
   entity_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
   },
   action: {
      type: Sequelize.ENUM("submitted", "approved", "rejected", "reopened"),
      allowNull: false,
   },
   notes: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   performed_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   record_client_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   record_company_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
})

VerificationLog.addScope('findByEntity', (entity_type, entity_id) => ({
  where: { entity_type, entity_id }
}))

VerificationLog.addScope('findByClient', (client_id) => ({
  where: { record_client_id: client_id }
}))

module.exports = VerificationLog
