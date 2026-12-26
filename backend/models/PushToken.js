const db = require('../database')
const Sequelize = require('sequelize')

// A phone that wants notifications while the app is closed: its Expo push token, the person
// signed in on it, the language the app shows (the phone shows the text as it is sent), and the
// app's runtime, which decides which app updates reach it (empty for an app that has not said).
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
   runtime: {
      type: Sequelize.STRING(20),
      allowNull: true,
   },
})

module.exports = PushToken
