const express = require('express');
const route = express.Router();
const Company = require('../models/Company');
const User = require('../models/User');
const Client = require('../models/Client');
const UserUpload = require('../models/UserUpload');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { resolveMediaUrl } = require('../utils/r2Storage');

route.get('/', verifyRoles(Roles?.company_findAllRoles), async (req, res) => {
    try {
        let query = Company.scope([]);

        if (!req?.tenant?.isSuperAdmin) {
            query = query.scope({ method: ['findByClient', req?.tenant?.clientId ?? req?.user?.client] });
        }

        query = query.scope('nonArchivedActive');

        const companiesList = await query.findAll({
            include: [
                {
                    model: User,
                    as: 'AddedByCompany',
                    attributes: ['id', 'first_name', 'last_name', 'upload_id'],
                },
                {
                    model: User,
                    as: 'UpdatedByCompany',
                    attributes: ['id', 'first_name', 'last_name', 'upload_id'],
                },
                {
                    model: Client,
                    as: 'ClientCompany',
                    attributes: ['id', 'full_name'],
                },
            ],
        });

        const updatedCompanies = await Promise.all(
            companiesList.map(async (company) => {
                const upload_added_by = company?.AddedByCompany?.upload_id
                    ? await UserUpload.findOne({ where: { id: company.AddedByCompany.upload_id }, attributes: ['filepath'] })
                    : null;
                const fullUrlAddedBy = resolveMediaUrl(upload_added_by?.filepath, req);

                return {
                    ...company.toJSON(),
                    company_logo: company?.company_logo
                        ? JSON.parse(company.company_logo)?.map((item) => ({
                            ...item,
                            filepath: resolveMediaUrl(item?.filepath, req),
                        }))
                        : [],
                    stamp: company?.stamp
                        ? JSON.parse(company.stamp)?.map((item) => ({
                            ...item,
                            filepath: resolveMediaUrl(item?.filepath, req),
                        }))
                        : [],
                    added_user_name: `${company?.AddedByCompany?.first_name ?? ''} ${company?.AddedByCompany?.last_name ?? ''}`.trim(),
                    added_user_url: fullUrlAddedBy,
                };
            })
        );

        res.json(updatedCompanies.sort((a, b) => a.id - b.id));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/:id', verifyRoles(Roles?.company_findOneRoles), async (req, res) => {
    try {
        const company = await Company.findOne({
            where: { id: req.params.id },
            include: [
                { model: User, as: 'AddedByCompany', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
                { model: User, as: 'UpdatedByCompany', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
                { model: Client, as: 'ClientCompany', attributes: ['id', 'full_name'] },
            ],
        });

        if (!company) {
            return res.json({ error: true, message: 'Company not found' });
        }

        if (!req?.tenant?.isSuperAdmin && company.record_client_id !== req?.tenant?.clientId) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        res.json(company);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', verifyRoles(Roles?.company_createRoles), async (req, res) => {
    try {
        const {
            _name, _email, _phone, _website, _street, _city, _stateprovince,
            _country, _zippostal_code, _primary_color, _default_tax_rate,
            _company_logo, _stamp, record_client_id,
        } = req.body;

        await Company.create({
            name: _name || null,
            email: _email || null,
            phone: _phone || null,
            website: _website || null,
            street: _street || null,
            city: _city || null,
            stateprovince: _stateprovince || null,
            country: _country || null,
            zippostal_code: _zippostal_code || null,
            primary_color: _primary_color || null,
            default_tax_rate: _default_tax_rate || null,
            company_logo: _company_logo ? JSON.stringify(_company_logo) : null,
            stamp: _stamp ? JSON.stringify(_stamp) : null,
            added_by: req.user.id,
            updated_by: req.user.id,
            record_client_id: record_client_id ?? req?.user?.client ?? req?.tenant?.clientId ?? 1,
        });

        return res.json({ message: 'Successfully Created' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/', verifyRoles(Roles?.company_saveRoles), async (req, res) => {
    try {
        const { id, _name, _email, _phone, _website, _street, _city, _stateprovince, _country, _zippostal_code, _primary_color, _default_tax_rate, _company_logo, _stamp } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const company = await Company.findOne({ where: { id } });
        if (!company) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        if (!req?.tenant?.isSuperAdmin && company.record_client_id !== req?.tenant?.clientId) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        if (_name != null) company.name = _name;
        if (_email != null) company.email = _email;
        if (_phone != null) company.phone = _phone;
        if (_website != null) company.website = _website;
        if (_street != null) company.street = _street;
        if (_city != null) company.city = _city;
        if (_stateprovince != null) company.stateprovince = _stateprovince;
        if (_country != null) company.country = _country;
        if (_zippostal_code != null) company.zippostal_code = _zippostal_code;
        if (_primary_color != null) company.primary_color = _primary_color;
        if (_default_tax_rate != null) company.default_tax_rate = _default_tax_rate;
        if (_company_logo != null) company.company_logo = JSON.stringify(_company_logo);
        if (_stamp != null) company.stamp = JSON.stringify(_stamp);

        company.updated_by = req.user.id;
        await company.save();

        return res.json({ message: 'Successfully Updated' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.delete('/', verifyRoles(Roles?.company_destroyRoles), async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const company = await Company.findOne({ where: { id } });
        if (!company) {
            return res.json({ error: true, message: 'Company not found' });
        }

        if (!req?.tenant?.isSuperAdmin && company.record_client_id !== req?.tenant?.clientId) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        const usersCount = await User.count({ where: { record_company_id: id } });
        if (usersCount > 0) {
            return res.json({ error: true, message: 'Delete related users first!' });
        }

        await Company.destroy({ where: { id } });
        return res.json({ message: 'Successfully Deleted' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
