const express = require('express');
const route = express.Router();
const Client = require('../models/Client');
const Company = require('../models/Company');
const User = require('../models/User');
const UserUpload = require('../models/UserUpload');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');

route.get('/', verifyRoles(Roles?.client_findAllRoles), async (req, res) => {
    try {
        const clientsList = await Client.findAll({
            include: [
                { model: User, as: 'AddedByClient', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
                { model: User, as: 'UpdatedByClient', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
            ],
        });

        const updatedClients = await Promise.all(
            clientsList.map(async (client) => {
                const companiesCount = await Company.count({ where: { record_client_id: client.id } });
                return {
                    ...client.toJSON(),
                    companiesCount,
                    added_user_name: `${client?.AddedByClient?.first_name ?? ''} ${client?.AddedByClient?.last_name ?? ''}`.trim(),
                };
            })
        );

        res.json(updatedClients.sort((a, b) => a.id - b.id));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/:id', verifyRoles(Roles?.client_findOneRoles), async (req, res) => {
    try {
        const client = await Client.findOne({
            where: { id: req.params.id },
            include: [
                { model: User, as: 'AddedByClient', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
                { model: User, as: 'UpdatedByClient', attributes: ['id', 'first_name', 'last_name', 'upload_id'] },
            ],
        });

        if (!client) {
            return res.json({ error: true, message: 'Client not found' });
        }

        const companiesCount = await Company.count({ where: { record_client_id: client.id } });
        res.json({ ...client.toJSON(), companiesCount });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', verifyRoles(Roles?.client_createRoles), async (req, res) => {
    try {
        const { _full_name, _email, _phone, _address, _licenses, _about_client } = req.body;

        await Client.create({
            full_name: _full_name,
            email: _email,
            phone: _phone,
            address: _address,
            licenses: _licenses,
            about_client: _about_client,
            added_by: req.user.id,
            updated_by: req.user.id,
        });

        return res.json({ message: 'Successfully Created' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/', verifyRoles(Roles?.client_saveRoles), async (req, res) => {
    try {
        const { id, _full_name, _email, _phone, _address, _licenses, _about_client } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const client = await Client.findOne({ where: { id } });
        if (!client) {
            return res.json({ error: true, message: 'Client not found' });
        }

        if (_full_name != null) client.full_name = _full_name;
        if (_email != null) client.email = _email;
        if (_phone != null) client.phone = _phone;
        if (_address != null) client.address = _address;
        if (_licenses != null) {
            const companies = await Company.count({ where: { record_client_id: id } });
            if (companies > _licenses) {
                return res.json({ error: true, message: 'Licenses should be >= number of companies' });
            }
            client.licenses = _licenses;
        }
        if (_about_client != null) client.about_client = _about_client;

        client.updated_by = req.user.id;
        await client.save();

        return res.json({ message: 'Successfully Updated' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.delete('/', verifyRoles(Roles?.client_destroyRoles), async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const client = await Client.findOne({ where: { id } });
        if (!client) {
            return res.json({ error: true, message: 'Client not found' });
        }

        if (await Company.count({ where: { record_client_id: id } }) > 0) {
            return res.json({ error: true, message: 'Delete related companies first!' });
        }

        await Client.destroy({ where: { id } });
        return res.json({ message: 'Successfully Deleted' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
