const db = require('../database')
const Sequelize = require('sequelize')

const LandlordProfile = db.define('LandlordProfile', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   user_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      unique: true,
   },
   national_id: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   id_document: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   ownership_document: {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Property ownership deed / title document (JSON file metadata)',
   },
   authorization_document: {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Authorization / power of attorney to manage the property (JSON file metadata)',
   },
   ownership_claim: {
      type: Sequelize.ENUM('owner', 'authorized'),
      allowNull: true,
      comment: 'owner = upload ownership deed; authorized = upload authorization / POA',
   },
   business_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   address: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   city: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   bio: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   verification_status: {
      type: Sequelize.ENUM("pending", "verified", "rejected"),
      allowNull: false,
      defaultValue: "pending",
   },
   verified_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   verified_at: {
      type: Sequelize.DATE,
      allowNull: true,
   },
   rejection_reason: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   isRecordArchived: {
      type: Sequelize.BOOLEAN,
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
   record_inactive_reason: {
      type: Sequelize.TEXT,
      defaultValue: "",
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

LandlordProfile.addScope('findByClient', (client_id) => ({
  where: { record_client_id: client_id }
}))

LandlordProfile.addScope('nonArchivedActive', {
  where: {
    isRecordArchived: false,
    is_record_active: true,
  }
})

LandlordProfile.addScope('pending', {
  where: { verification_status: 'pending' }
})

LandlordProfile.addScope('verified', {
  where: { verification_status: 'verified' }
})

LandlordProfile.addScope('search', (query, searchFields = ['business_name', 'national_id', 'city']) => ({
  where: {
    [Sequelize.Op.or]: searchFields.map((field) => ({
      [field]: { [Sequelize.Op.like]: `%${query}%` }
    })),
  }
}))

module.exports = LandlordProfile
