const db = require('../database')
const Sequelize = require('sequelize')

const User = db.define('User', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true,
    },
    first_name: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: false,
        defaultValue: '',
        autoIncrement: false,
    },
    middle_name: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: false,
        defaultValue: '',
        autoIncrement: false,
    },
    last_name: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: false,
        defaultValue: '',
        autoIncrement: false,
    },
    username: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
        autoIncrement: false,
    },
    email: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
        autoIncrement: false,
    },
    phone: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: false,
        defaultValue: '',
        autoIncrement: false,
    },
    password: {
        // An RSA-encrypted bcrypt hash (utils/passwordCrypto.js), longer than 255 characters.
        type: Sequelize.STRING(1024),
    },
    about_me: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: '',
    },

    gender: {
        type: Sequelize.ENUM("Male", "Female"),
        defaultValue: 'Male',
    },
    date_of_birth: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
    },
    // SHA-256 fingerprints of the refresh token and of the one it replaced (utils/refreshTokens.js).
    refresh_token: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
    },
    previous_refresh_token: {
        type: Sequelize.STRING(64),
        allowNull: true,
        defaultValue: '',
    },
    refresh_rotated_at: {
        type: Sequelize.DATE,
        allowNull: true,
    },
    reset_password_token: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
    },
    registration_token: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
    },
    confirmation_token: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: '',
    },
    active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
    },
    blocked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
    },
    confirmed: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
    },
    custom_fields: {
        type: Sequelize.TEXT,
        defaultValue: "[]"
    },
    warehouse_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
    },       
    employee_id: {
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
    device_otp: {
        type: Sequelize.STRING,
        allowNull: true,
    },
})
// Password hashes and sign-in tokens never leave the server, whichever route sends the account.
const SECRET_FIELDS = ['password', 'refresh_token', 'previous_refresh_token', 'refresh_rotated_at', 'reset_password_token', 'registration_token', 'confirmation_token', 'device_otp'];
User.prototype.toJSON = function () {
    const data = { ...this.get({ plain: true }) };
    for (const field of SECRET_FIELDS) delete data[field];
    return data;
};

module.exports = User