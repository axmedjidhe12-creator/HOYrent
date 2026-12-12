const db = require('../database');
const LandlordProfile = require('../models/LandlordProfile');

/**
 * Adds ownership / authorization document columns to LandlordProfiles.
 * Safe to re-run: skips columns that already exist.
 */
const landlordProfileDocuments = async () => {
    const queryInterface = db.getQueryInterface();
    const tableName = LandlordProfile.tableName || 'LandlordProfiles';

    let existing = {};
    try {
        existing = await queryInterface.describeTable(tableName);
    } catch (err) {
        // Table may not exist yet — create from the model definition.
        await LandlordProfile.sync();
        existing = await queryInterface.describeTable(tableName);
    }

    if (!existing.ownership_document) {
        await queryInterface.addColumn(tableName, 'ownership_document', {
            type: db.Sequelize.TEXT,
            allowNull: true,
            comment: 'Property ownership deed / title document (JSON file metadata)',
        });
    }

    if (!existing.authorization_document) {
        await queryInterface.addColumn(tableName, 'authorization_document', {
            type: db.Sequelize.TEXT,
            allowNull: true,
            comment: 'Authorization / power of attorney to manage the property (JSON file metadata)',
        });
    }

    if (!existing.ownership_claim) {
        await queryInterface.addColumn(tableName, 'ownership_claim', {
            type: db.Sequelize.ENUM('owner', 'authorized'),
            allowNull: true,
            comment: 'owner = upload ownership deed; authorized = upload authorization / POA',
        });
    }
};

module.exports = landlordProfileDocuments;
