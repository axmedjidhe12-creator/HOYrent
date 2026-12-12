const db = require('../database')
const Sequelize = require('sequelize')

const LandlordSubscription = db.define('LandlordSubscription', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    allowNull: false,
    autoIncrement: true,
  },
  landlord_user_id: {
    type: Sequelize.INTEGER,
    allowNull: false,
  },
  plan_id: {
    type: Sequelize.INTEGER,
    allowNull: false,
  },
  status: {
    type: Sequelize.ENUM('pending', 'active', 'cancelled', 'trialing'),
    allowNull: false,
    defaultValue: 'pending',
  },
  custom_price_cents: {
    type: Sequelize.INTEGER,
    allowNull: true,
    comment: 'Enterprise custom monthly price in minor units',
  },
  currency: {
    type: Sequelize.ENUM('ETB', 'USD', 'EUR', 'SOS'),
    allowNull: false,
    defaultValue: 'ETB',
  },
  notes: {
    type: Sequelize.TEXT,
    allowNull: true,
  },
  started_at: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  expires_at: {
    type: Sequelize.DATE,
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

LandlordSubscription.addScope('findByLandlord', (landlord_user_id) => ({
  where: { landlord_user_id },
}))

LandlordSubscription.addScope('activeOrTrialing', {
  where: {
    status: { [Sequelize.Op.in]: ['active', 'trialing'] },
  },
})

module.exports = LandlordSubscription
