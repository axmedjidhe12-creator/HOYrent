const db = require('../database')
const Sequelize = require('sequelize')
const User = require('./User')
const Role = require('./Role')

const Client = db.define('Client', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   full_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   email: {
      type: Sequelize.STRING,
      allowNull: false,
   },
   phone: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   address: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   licenses: {
      type: Sequelize.DOUBLE,
      allowNull: true,
   },
   about_client: {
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
})

Client.addHook('beforeDestroy', async (client) => {
   await User.destroy({ where: { record_client_id: client.id } });
   await Role.destroy({ where: { record_client_id: client.id } });
});

module.exports = Client
