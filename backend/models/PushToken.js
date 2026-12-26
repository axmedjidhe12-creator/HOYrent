const db = require('../database')
const Sequelize = require('sequelize')

// A phone that wants notifications while the app is closed: its Expo push token, the person
// signed in on it, and the language the app shows (the phone shows the text as it is sent).
const PushToken = db.define('PushToken', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   user_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
   },
   token: {
      type: Sequelize.STRING(255),
      allowNull: false,
      unique: true,
   },
   language: {
      type: Sequelize.STRING(5),
      allowNull: false,
      defaultValue: 'en',
   },
})

module.exports = PushToken
