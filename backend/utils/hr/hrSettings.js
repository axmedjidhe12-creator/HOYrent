const HrSetting = require('../../models/HrSetting');

/** Company HR settings; created with safe defaults on first access. */
async function getSettings(companyId, clientId = null, transaction) {
    const [settings] = await HrSetting.findOrCreate({
        where: { record_company_id: companyId ?? null },
        defaults: { record_company_id: companyId ?? null, record_client_id: clientId },
        transaction,
    });
    return settings;
}

module.exports = { getSettings };
