const db = require('../database');
const Sequelize = require('sequelize');

const BrandingSettings = db.define('BrandingSettings', {
  id: {
    type: Sequelize.INTEGER,
    primaryKey: true,
    allowNull: false,
    autoIncrement: true,
  },
  record_client_id: {
    type: Sequelize.INTEGER,
    allowNull: false,
    unique: true,
  },
  settings_json: {
    type: Sequelize.TEXT,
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
});

BrandingSettings.addScope('findByClient', (client_id) => ({
  where: {
    record_client_id: client_id,
  },
}));

module.exports = BrandingSettings;
