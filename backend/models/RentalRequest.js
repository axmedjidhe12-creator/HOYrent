const db = require('../database')
const Sequelize = require('sequelize')

const RentalRequest = db.define('RentalRequest', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   property_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
   },
   tenant_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
   },
   queue_position: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
   },
   status: {
      type: Sequelize.ENUM("pending", "under_review", "accepted", "rejected", "expired", "cancelled"),
      allowNull: false,
      defaultValue: "pending",
   },
   message: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   expires_at: {
      type: Sequelize.DATE,
      allowNull: true,
   },
   reserved_at: {
      type: Sequelize.DATE,
      allowNull: true,
   },
   reviewed_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   reviewed_at: {
      type: Sequelize.DATE,
      allowNull: true,
   },
   review_notes: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   isRecordArchived: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
   },
   // The tenant took this finished request off their own list; others still see it.
   hidden_by_tenant: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
   },
   archived_reason: {
      type: Sequelize.TEXT,
      defaultValue: "",
   },
   is_record_active: {
      type: Sequelize.BOOLEAN,
      defaultValue: true,
   },
   record_client_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   record_company_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   added_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   updated_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
})

RentalRequest.addScope('findByClient', (client_id) => ({
  where: { record_client_id: client_id }
}))

RentalRequest.addScope('findByTenant', (tenant_id) => ({
  where: { tenant_id }
}))

RentalRequest.addScope('findByProperty', (property_id) => ({
  where: { property_id }
}))

RentalRequest.addScope('activeQueue', {
  where: {
    status: { [Sequelize.Op.in]: ['pending', 'under_review'] },
    isRecordArchived: false,
    is_record_active: true,
  }
})

RentalRequest.addScope('nonArchivedActive', {
  where: {
    isRecordArchived: false,
    is_record_active: true,
  }
})

module.exports = RentalRequest
