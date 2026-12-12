const db = require('../database')
const Sequelize = require('sequelize')

const SubscriptionPlan = db.define('SubscriptionPlan', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    allowNull: false,
    autoIncrement: true,
  },
  code: {
    type: Sequelize.STRING,
    allowNull: false,
    unique: true,
  },
  name: {
    type: Sequelize.STRING,
    allowNull: false,
  },
  description: {
    type: Sequelize.TEXT,
    allowNull: true,
  },
  price_cents: {
    type: Sequelize.INTEGER,
    allowNull: true,
    comment: 'Monthly price in minor units; null for custom/Enterprise',
  },
  currency: {
    type: Sequelize.ENUM('ETB', 'USD', 'EUR', 'SOS'),
    allowNull: false,
    defaultValue: 'ETB',
  },
  min_properties: {
    type: Sequelize.INTEGER,
    allowNull: true,
  },
  max_properties: {
    type: Sequelize.INTEGER,
    allowNull: true,
    comment: 'null = unlimited',
  },
  is_active: {
    type: Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  sort_order: {
    type: Sequelize.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
})

SubscriptionPlan.addScope('active', {
  where: { is_active: true },
})

module.exports = SubscriptionPlan
