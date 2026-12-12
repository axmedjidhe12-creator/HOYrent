const db = require('../database')
const Sequelize = require('sequelize')

const SubscriptionBilling = db.define('SubscriptionBilling', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    allowNull: false,
    autoIncrement: true,
  },
  invoice_number: {
    type: Sequelize.STRING,
    allowNull: false,
    unique: true,
  },
  landlord_user_id: {
    type: Sequelize.INTEGER,
    allowNull: false,
  },
  subscription_id: {
    type: Sequelize.INTEGER,
    allowNull: true,
    comment: 'Set when landlord submits payment (subscribe)',
  },
  plan_id: {
    type: Sequelize.INTEGER,
    allowNull: false,
  },
  amount_cents: {
    type: Sequelize.INTEGER,
    allowNull: false,
  },
  currency: {
    type: Sequelize.ENUM('ETB', 'USD', 'EUR', 'SOS'),
    allowNull: false,
    defaultValue: 'ETB',
  },
  status: {
    type: Sequelize.ENUM(
      'pending_payment',
      'awaiting_confirmation',
      'paid',
      'failed',
      'cancelled',
      'refunded'
    ),
    allowNull: false,
    defaultValue: 'pending_payment',
  },
  payment_method: {
    type: Sequelize.ENUM(
      'bank_transfer',
      'mobile_money',
      'card_manual',
      'cash',
      'other'
    ),
    allowNull: true,
  },
  payment_reference: {
    type: Sequelize.STRING,
    allowNull: true,
  },
  notes: {
    type: Sequelize.TEXT,
    allowNull: true,
  },
  period_start: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  period_end: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  submitted_at: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  paid_at: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  confirmed_by: {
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

module.exports = SubscriptionBilling
