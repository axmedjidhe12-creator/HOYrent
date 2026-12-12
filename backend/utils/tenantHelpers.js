const Company = require('../models/Company');
const { resolveMediaUrl } = require('./r2Storage');

function formatAddress(company) {
    const parts = [
        company?.street,
        company?.city,
        company?.stateprovince,
        company?.zippostal_code,
        company?.country,
    ];
    return parts.filter(Boolean).join(', ');
}

async function buildCompaniesPayload(req, user, permissions) {
    const companies = await Company.findAll({
        where: permissions.includes('Manage Companies')
            ? { record_client_id: user?.record_client_id }
            : { id: user?.record_company_id },
    });

    const allCompanies = [];

    companies?.forEach((company) => {
        const logos = company?.company_logo
            ? JSON.parse(company.company_logo)?.map((item) => ({
                ...item,
                filepath: resolveMediaUrl(item?.filepath, req),
            }))
            : [];
        const printLogos = company?.print_logo
            ? JSON.parse(company.print_logo)?.map((item) => ({
                ...item,
                filepath: resolveMediaUrl(item?.filepath, req),
            }))
            : [];
        const stamps = company?.stamp
            ? JSON.parse(company.stamp)?.map((item) => ({
                ...item,
                filepath: resolveMediaUrl(item?.filepath, req),
            }))
            : [];

        allCompanies.push({
            id: company.id,
            name: company?.name,
            logo: logos?.[0]?.filepath ?? '',
            printLogo: printLogos?.[0]?.filepath ?? '',
            stamp: stamps?.[0]?.filepath ?? '',
            email: company?.email,
            phone: company?.phone,
            address: formatAddress(company),
            default_tax_rate: company?.default_tax_rate ?? 0,
        });
    });

    return allCompanies;
}

module.exports = { buildCompaniesPayload, formatAddress };
