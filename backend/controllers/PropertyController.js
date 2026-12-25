const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const Property = require('../models/Property');
const LandlordProfile = require('../models/LandlordProfile');
const User = require('../models/User');
const VerificationLog = require('../models/VerificationLog');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { canViewAllProperties } = require('../utils/rentalScopeHelpers');
const { assertCanAddProperty } = require('../utils/subscriptionHelpers');
const { FOLDERS, uploadFile, resolveMediaUrl, toObjectKey } = require('../utils/r2Storage');
const { notifyUser, notifyAdmins, NOTIFY } = require('../utils/notificationHelpers');
const { closeQueueForRented } = require('../utils/queueHelpers');

const parseJson = (value, fallback = []) => {
    if (!value) return fallback;
    try {
        return typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
        return fallback;
    }
};

const toNumberOrNull = (value) => {
    if (value === undefined || value === null || value === '') return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
};

const uploadPropertyFiles = async (reqFiles) => {
    if (!reqFiles?.file) return [];
    const files = Array.isArray(reqFiles.file) ? reqFiles.file : [reqFiles.file];
    const uploaded = [];
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const result = await uploadFile(file, FOLDERS.PROPERTIES, {
            suffix: `${i}-${Math.random().toString(36).slice(2, 8)}`,
        });
        uploaded.push({
            filename: result.filename,
            filepath: result.filepath,
            mimetype: result.mimetype,
            size: result.size,
            type: result.type,
        });
    }
    return uploaded;
};

/** A home needs 3 to 12 photographs. The website and the mobile app ask for the same. */
const MIN_IMAGES = 3;
const MAX_IMAGES = 12;

const countUploads = (reqFiles) => {
    if (!reqFiles?.file) return 0;
    return Array.isArray(reqFiles.file) ? reqFiles.file.length : 1;
};

const imageCountError = (count) => {
    if (count < MIN_IMAGES) return `Add at least ${MIN_IMAGES} photos`;
    if (count > MAX_IMAGES) return `Add no more than ${MAX_IMAGES} photos`;
    return null;
};

const withImageUrls = (req, images) =>
    parseJson(images).map((item) => ({
        ...item,
        filepath: resolveMediaUrl(item?.filepath, req),
    }));

/**
 * The photos a landlord keeps when editing a home. Only photos the home already has can be kept,
 * so a link to a picture somewhere else, or to another home's photo, never becomes one of its photos.
 * The stored entry is kept, not what the browser sent back. Returns null when one is not the home's.
 */
const keptImages = (sent, stored) => {
    const byKey = new Map(parseJson(stored).map((image) => [toObjectKey(image?.filepath), image]));
    const kept = [];
    for (const image of parseJson(sent)) {
        const key = toObjectKey(typeof image === 'string' ? image : image?.filepath);
        const own = key ? byKey.get(key) : null;
        if (!own) return null;
        if (!kept.includes(own)) kept.push(own);
    }
    return kept;
};

const imageKeys = (images) => parseJson(images).map((image) => toObjectKey(image?.filepath)).sort().join('\n');

const sameText = (a, b) => String(a ?? '').trim() === String(b ?? '').trim();
const sameNumber = (a, b) => toNumberOrNull(a) === toNumberOrNull(b);

/** What tenants are shown about a home, and so what an inspector has checked. */
const LISTING_FIELDS = [
    ['title', sameText],
    ['description', sameText],
    ['address', sameText],
    ['city', sameText],
    ['stateprovince', sameText],
    ['country', sameText],
    ['zippostal_code', sameText],
    ['price', sameNumber],
    ['currency', sameText],
    ['bedrooms', sameNumber],
    ['bathrooms', sameNumber],
    ['area_sqm', sameNumber],
    ['property_type', sameText],
    ['amenities', (a, b) => JSON.stringify(parseJson(a)) === JSON.stringify(parseJson(b))],
    ['images', (a, b) => imageKeys(a) === imageKeys(b)],
];

const listingChanged = (before, property) =>
    LISTING_FIELDS.some(([field, same]) => !same(before[field], property[field]));

const canManageProperty = (req, property) => {
    if (req?.tenant?.isSuperAdmin) return true;
    if (property.landlord_id === req.user.id) return true;
    return false;
};

route.get('/', verifyRoles(Roles?.property_findAllRoles), async (req, res) => {
    try {
        let query = Property.scope(['nonArchivedActive']);

        if (!canViewAllProperties(req)) {
            query = query.scope({ method: ['findByLandlord', req.user.id] });
        } else if (!req?.tenant?.isSuperAdmin && req?.tenant?.clientId) {
            query = query.scope({ method: ['findByClient', req.tenant.clientId] });
        }

        if (req.query.q) {
            query = query.scope({ method: ['search', req.query.q] });
        }

        const properties = await query.findAll({
            include: [
                {
                    model: User,
                    as: 'PropertyLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
                {
                    model: User,
                    as: 'VerifiedByProperty',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
            order: [['id', 'DESC']],
        });

        // Homes still waiting for verification come first, the newest at the top; then the rejected; the verified last.
        const rank = (property) =>
            property.status === 'pending_verification' ? 0 : !property.is_verified ? 1 : 2;
        properties.sort(
            (a, b) =>
                rank(a) - rank(b) ||
                new Date(b.createdAt) - new Date(a.createdAt) ||
                b.id - a.id
        );

        res.json(
            properties.map((property) => ({
                ...property.toJSON(),
                images: withImageUrls(req, property.images),
                amenities: parseJson(property.amenities),
            }))
        );
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/verified', verifyRoles(Roles?.property_findVerifiedRoles), async (req, res) => {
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
        });

        res.json(
            properties.map((property) => ({
                ...property.toJSON(),
                images: withImageUrls(req, property.images),
                amenities: parseJson(property.amenities),
            }))
        );
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/:id', verifyRoles(Roles?.property_findOneRoles), async (req, res) => {
    try {
        const property = await Property.findOne({
            where: { id: req.params.id },
            include: [
                {
                    model: User,
                    as: 'PropertyLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
                {
                    model: User,
                    as: 'VerifiedByProperty',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
        });

        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        // "View Properties" is every landlord's permission, so it does not open other people's drafts.
        const canViewUnverified = canManageProperty(req, property) || canViewAllProperties(req);

        if (!property.is_verified && !canViewUnverified) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        res.json({
            ...property.toJSON(),
            images: withImageUrls(req, property.images),
            amenities: parseJson(property.amenities),
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', verifyRoles(Roles?.property_createRoles), async (req, res) => {
    try {
        const landlord = await LandlordProfile.findOne({ where: { user_id: req.user.id } });
        if (!landlord) {
            return res.json({ error: true, message: 'Create a landlord profile first' });
        }
        if (landlord.verification_status !== 'verified' && !req?.tenant?.isSuperAdmin) {
            return res.json({ error: true, message: 'Landlord must be verified before listing properties' });
        }

        if (!req?.tenant?.isSuperAdmin) {
            const limitCheck = await assertCanAddProperty(req.user.id);
            if (!limitCheck.allowed) {
                return res.json({ error: true, message: limitCheck.message });
            }
        }

        const {
            _title,
            _description,
            _address,
            _city,
            _stateprovince,
            _country,
            _zippostal_code,
            _price,
            _currency,
            _bedrooms,
            _bathrooms,
            _area_sqm,
            _property_type,
            _amenities,
        } = req.body;

        if (!_title) {
            return res.json({ error: true, message: 'Title is required' });
        }
        const rent = toNumberOrNull(_price);
        if (rent == null || rent <= 0) {
            return res.json({ error: true, message: 'Monthly Rent is required' });
        }
        // A new home has no photos yet: every one of them is uploaded and checked here.
        const photoError = imageCountError(countUploads(req.files));
        if (photoError) {
            return res.json({ error: true, message: photoError });
        }

        const images = await uploadPropertyFiles(req.files);

        const property = await Property.create({
            landlord_id: req.user.id,
            title: _title,
            description: _description || null,
            address: _address || null,
            city: _city || null,
            stateprovince: _stateprovince || null,
            country: _country || null,
            zippostal_code: _zippostal_code || null,
            price: toNumberOrNull(_price),
            currency: _currency || 'ETB',
            bedrooms: toNumberOrNull(_bedrooms),
            bathrooms: toNumberOrNull(_bathrooms),
            area_sqm: toNumberOrNull(_area_sqm),
            property_type: _property_type || 'Apartment',
            amenities: JSON.stringify(parseJson(_amenities)),
            images: images.length ? JSON.stringify(images) : null,
            status: 'pending_verification',
            is_verified: false,
            is_available: true,
            added_by: req.user.id,
            updated_by: req.user.id,
            record_client_id: req?.user?.client ?? req?.tenant?.clientId ?? 1,
            record_company_id: req?.user?.company ?? req?.tenant?.companyId ?? 1,
        });

        await VerificationLog.create({
            entity_type: 'property',
            entity_id: property.id,
            action: 'submitted',
            notes: 'Property submitted for verification',
            performed_by: req.user.id,
            record_client_id: property.record_client_id,
            record_company_id: property.record_company_id,
        });

        await notifyUser({
            toUserId: req.user.id,
            fromUserId: null,
            type: 'property_queued',
            message: `Your property "${property.title}" was queued for verification.`,
            link: '/properties',
            io: req.app.locals.io,
        });

        await notifyAdmins({
            fromUserId: req.user.id,
            type: 'property_pending',
            permissions: NOTIFY.properties,
            message: `Property "${property.title}" is pending verification.`,
            link: '/properties',
            io: req.app.locals.io,
        });

        return res.json({ message: 'Successfully Created', id: property.id });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/', verifyRoles(Roles?.property_saveRoles), async (req, res) => {
    try {
        const {
            id,
            _title,
            _description,
            _address,
            _city,
            _stateprovince,
            _country,
            _zippostal_code,
            _price,
            _currency,
            _bedrooms,
            _bathrooms,
            _area_sqm,
            _property_type,
            _amenities,
            _images,
            _is_available,
            _status,
        } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const property = await Property.findOne({ where: { id } });
        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        if (!canManageProperty(req, property)) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        const wasRented = property.status === 'rented';
        // A copy: without includes, get({ plain: true }) hands back the very object the edits change.
        const before = { ...property.get({ plain: true }) };

        // Checked before anything is uploaded: a refused edit leaves no files behind.
        const kept = _images != null ? keptImages(_images, property.images) : parseJson(property.images);
        if (!kept) {
            return res.json({ error: true, message: 'Only photos this home already has can be kept' });
        }
        if (_images != null || countUploads(req.files)) {
            // Only a change to the photographs is held to the 3 to 12: marking a home rented is not.
            const photoError = imageCountError(kept.length + countUploads(req.files));
            if (photoError) {
                return res.json({ error: true, message: photoError });
            }
        }

        if (_title != null) property.title = _title;
        if (_description != null) property.description = _description;
        if (_address != null) property.address = _address;
        if (_city != null) property.city = _city;
        if (_stateprovince != null) property.stateprovince = _stateprovince;
        if (_country != null) property.country = _country;
        if (_zippostal_code != null) property.zippostal_code = _zippostal_code;
        if (_price !== undefined) property.price = toNumberOrNull(_price);
        if (_currency != null) property.currency = _currency;
        if (_bedrooms !== undefined) property.bedrooms = toNumberOrNull(_bedrooms);
        if (_bathrooms !== undefined) property.bathrooms = toNumberOrNull(_bathrooms);
        if (_area_sqm !== undefined) property.area_sqm = toNumberOrNull(_area_sqm);
        if (_property_type != null) property.property_type = _property_type;
        if (_amenities != null) property.amenities = JSON.stringify(parseJson(_amenities));
        if (_is_available != null) {
            property.is_available = _is_available === true || _is_available === 'true' || _is_available === '1';
        }

        if (_status != null && ['active', 'rented', 'inactive'].includes(_status)) {
            if (property.is_verified || req?.tenant?.isSuperAdmin) {
                property.status = _status;
            }
        }

        const uploaded = await uploadPropertyFiles(req.files);
        if (_images != null || uploaded.length) {
            property.images = JSON.stringify([...kept, ...uploaded]);
        }

        // What an inspector approved is what tenants see: a changed listing is checked again.
        // Administrators verify homes themselves, so their edits need no second look.
        const alreadyWaiting =
            before.status === 'pending_verification' || (before.status === 'rented' && !before.is_verified);
        const review = !req?.tenant?.isSuperAdmin && !alreadyWaiting && listingChanged(before, property);
        if (review) {
            property.is_verified = false;
            property.rejection_reason = null;
            // A rented home stays rented: only its listing waits for the inspector.
            if (property.status !== 'rented') property.status = 'pending_verification';
        }

        property.updated_by = req.user.id;
        await property.save();

        if (!wasRented && property.status === 'rented') {
            await closeQueueForRented(property, { actorId: req.user.id, io: req.app.locals.io });
        }

        if (review) {
            await VerificationLog.create({
                entity_type: 'property',
                entity_id: property.id,
                action: 'submitted',
                notes: before.is_verified
                    ? 'Verified property changed by its landlord; submitted for verification again'
                    : 'Property changed by its landlord; submitted for verification again',
                performed_by: req.user.id,
                record_client_id: property.record_client_id,
                record_company_id: property.record_company_id,
            });

            await notifyAdmins({
                fromUserId: req.user.id,
                type: 'property_pending',
                permissions: NOTIFY.properties,
                message: `Property "${property.title}" was changed and is pending verification again.`,
                link: '/properties',
                io: req.app.locals.io,
            });
        }

        return res.json({ message: 'Successfully Updated', review });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/verify', verifyRoles(Roles?.property_verifyRoles), async (req, res) => {
    try {
        const { id, _status, _rejection_reason, _notes } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        if (!['verified', 'rejected'].includes(_status)) {
            return res.json({ error: true, message: 'Status must be verified or rejected' });
        }

        const property = await Property.findOne({ where: { id } });
        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        const landlord = await LandlordProfile.findOne({ where: { user_id: property.landlord_id } });
        if (_status === 'verified' && landlord?.verification_status !== 'verified') {
            return res.json({ error: true, message: 'Landlord must be verified before verifying property' });
        }

        if (_status === 'verified') {
            property.is_verified = true;
            // A rented home that was checked again after a change is still rented.
            if (property.status !== 'rented') property.status = 'active';
            property.rejection_reason = null;
        } else {
            property.is_verified = false;
            property.status = 'inactive';
            property.rejection_reason = _rejection_reason || '';
        }

        property.verified_by = req.user.id;
        property.verified_at = new Date();
        property.updated_by = req.user.id;
        await property.save();

        await VerificationLog.create({
            entity_type: 'property',
            entity_id: property.id,
            action: _status === 'verified' ? 'approved' : 'rejected',
            notes: _notes || _rejection_reason || null,
            performed_by: req.user.id,
            record_client_id: property.record_client_id,
            record_company_id: property.record_company_id,
        });

        await notifyUser({
            toUserId: property.landlord_id,
            fromUserId: req.user.id,
            type: _status === 'verified' ? 'property_verified' : 'property_rejected',
            message:
                _status === 'verified'
                    ? `Your property "${property.title}" has been verified and is now active.`
                    : `Your property "${property.title}" was rejected${_rejection_reason ? `: ${_rejection_reason}` : '.'}`,
            link: '/properties',
            io: req.app.locals.io,
        });

        return res.json({ message: `Property ${_status} successfully` });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.delete('/', verifyRoles(Roles?.property_destroyRoles), async (req, res) => {
    try {
        const { id } = req.body;
        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const property = await Property.findOne({ where: { id } });
        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        if (!canManageProperty(req, property)) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        property.isRecordArchived = true;
        property.is_record_active = false;
        property.is_available = false;
        property.status = 'inactive';
        property.archived_reason = req.body._archived_reason || 'Deleted by owner';
        property.updated_by = req.user.id;
        await property.save();

        return res.json({ message: 'Successfully Deleted' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
