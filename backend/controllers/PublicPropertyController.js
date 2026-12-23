const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const Property = require('../models/Property');
const User = require('../models/User');
const { resolveMediaUrl } = require('../utils/r2Storage');

const parseJson = (value, fallback = []) => {
    if (!value) return fallback;
    try {
        return typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
        return fallback;
    }
};

const withImageUrls = (req, images) =>
    parseJson(images).map((item) => ({
        ...item,
        filepath: resolveMediaUrl(item?.filepath, req),
    }));

// Public-safe projection so we never leak internal ownership/audit fields.
const toPublicProperty = (req, property) => {
    const data = property.toJSON();
    const landlord = data.PropertyLandlord;
    return {
        id: data.id,
        title: data.title,
        description: data.description,
        address: data.address,
        city: data.city,
        stateprovince: data.stateprovince,
        country: data.country,
        price: data.price,
        currency: data.currency,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        area_sqm: data.area_sqm,
        property_type: data.property_type,
        status: data.status,
        is_verified: data.is_verified,
        is_available: data.is_available,
        images: withImageUrls(req, data.images),
        amenities: parseJson(data.amenities),
        landlord_name: landlord
            ? `${landlord.first_name ?? ''} ${landlord.last_name ?? ''}`.trim()
            : null,
        createdAt: data.createdAt,
    };
};

route.get('/properties', async (req, res) => {
    try {
        const where = {};

        if (req.query.city) where.city = { [Op.like]: `%${req.query.city}%` };
        if (req.query.property_type) where.property_type = req.query.property_type;
        if (req.query.min_price || req.query.max_price) {
            where.price = {};
            if (req.query.min_price) where.price[Op.gte] = Number(req.query.min_price);
            if (req.query.max_price) where.price[Op.lte] = Number(req.query.max_price);
        }
        if (req.query.bedrooms) where.bedrooms = Number(req.query.bedrooms);

        let query = Property.scope(['nonArchivedActive', 'verified']);

        if (req.query.q) {
            query = query.scope({ method: ['search', req.query.q] });
        }

        const limit = Math.min(Number(req.query.limit) || 50, 100);

        const properties = await query.findAll({
            where,
            include: [
                {
                    model: User,
                    as: 'PropertyLandlord',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
            order: [['createdAt', 'DESC']],
            limit,
        });

        res.json(properties.map((property) => toPublicProperty(req, property)));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/properties/:id', async (req, res) => {
    try {
        // A rented home is no longer listed, but its own page still opens and says that it is rented.
        const property = await Property.scope(['nonArchivedActive']).findOne({
            where: { id: req.params.id, is_verified: true, status: { [Op.in]: ['active', 'rented'] } },
            include: [
                {
                    model: User,
                    as: 'PropertyLandlord',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
        });

        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        res.json(toPublicProperty(req, property));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
