const db = require('../database')
const Sequelize = require('sequelize')

const Device = db.define('Device', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   device: {
      type: Sequelize.STRING,
      allowNull: false,
      unique: false,
      defaultValue: '',
      autoIncrement: false,
   }
}, { timestamps: false })
module.exports = Device