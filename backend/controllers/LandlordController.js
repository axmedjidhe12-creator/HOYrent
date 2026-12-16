const express = require('express');
const route = express.Router();
const LandlordProfile = require('../models/LandlordProfile');
const User = require('../models/User');
const VerificationLog = require('../models/VerificationLog');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { canViewAllLandlords } = require('../utils/rentalScopeHelpers');
const { FOLDERS, uploadFile, resolveMediaUrl, isR2Enabled } = require('../utils/r2Storage');
const { notifyUser, notifyAdmins } = require('../utils/notificationHelpers');

const parseImages = (value) => {
    if (!value) return [];
    try {
        return typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
        return [];
    }
};

const withImageUrls = (req, images) =>
    parseImages(images).map((item) => ({
        ...item,
        filepath: resolveMediaUrl(item?.filepath, req),
    }));

const toDocPayload = (landlord, req) => ({
    ...landlord.toJSON(),
    id_document: withImageUrls(req, landlord.id_document),
    ownership_document: withImageUrls(req, landlord.ownership_document),
    authorization_document: withImageUrls(req, landlord.authorization_document),
});

const getUploadedFile = (req, fieldName) => {
    const entry = req.files?.[fieldName];
    if (!entry) return null;
    return Array.isArray(entry) ? entry[0] : entry;
};

const uploadDocFile = async (file) => {
    if (!file) return null;
    if (!isR2Enabled()) {
        throw new Error(
            'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME.'
        );
    }
    const uploaded = await uploadFile(file, FOLDERS.LANDLORDS);
    // Prefer the public R2 CDN URL so documents open from Cloudflare directly
    const publicUrl = resolveMediaUrl(uploaded.filepath);
    return {
        filename: uploaded.filename,
        filepath: publicUrl || uploaded.filepath,
        mimetype: uploaded.mimetype,
        size: uploaded.size,
        type: 'r2',
        key: uploaded.key,
    };
};

const appendUploadedDoc = async (existingValue, file) => {
    const docs = parseImages(existingValue);
    const uploaded = await uploadDocFile(file);
    if (uploaded) docs.push(uploaded);
    return docs;
};

const stringifyDocs = (docs) => (docs?.length ? JSON.stringify(docs) : null);

const normalizeOwnershipClaim = (value) => {
    if (value === 'owner' || value === 'authorized') return value;
    return null;
};

/** `idDocs` are the stored or submitted ones; `idFile` is a new upload. */
const validateIdentity = (nationalId, idDocs, idFile) => {
    if (!String(nationalId ?? '').trim()) {
        return 'National ID number is required';
    }
    const docs = parseImages(idDocs);
    if (!idFile && !(Array.isArray(docs) && docs.length)) {
        return 'National ID document is required';
    }
    return null;
};

const validateClaimDocuments = (claim, ownershipDocs, authorizationDocs) => {
    if (!claim) {
        return 'Select whether you own the property or are authorized to manage it';
    }
    if (claim === 'owner' && !parseImages(ownershipDocs).length) {
        return 'Property ownership document is required when you own the property';
    }
    if (claim === 'authorized' && !parseImages(authorizationDocs).length) {
        return 'Authorization document is required when you manage the property on behalf of the owner';
    }
    return null;
};

route.get('/', verifyRoles(Roles?.landlord_findAllRoles), async (req, res) => {
    try {
        let query = LandlordProfile.scope(['nonArchivedActive']);
        const where = {};

        if (!canViewAllLandlords(req)) {
            where.user_id = req.user.id;
        }

        const landlords = await query.findAll({
            where,
            include: [
                {
                    model: User,
                    as: 'LandlordUser',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'username'],
                },
                {
                    model: User,
                    as: 'VerifiedByLandlord',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
            order: [['id', 'ASC']],
        });

        res.json(landlords.map((landlord) => toDocPayload(landlord, req)));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/me', verifyRoles(Roles?.landlord_findOneRoles), async (req, res) => {
    try {
        const landlord = await LandlordProfile.findOne({
            where: { user_id: req.user.id },
            include: [
                {
                    model: User,
                    as: 'LandlordUser',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'username'],
                },
            ],
        });

        if (!landlord) {
            return res.json({ error: true, message: 'Landlord profile not found' });
        }

        res.json(toDocPayload(landlord, req));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/:id', verifyRoles(Roles?.landlord_findOneRoles), async (req, res) => {
    try {
        const landlord = await LandlordProfile.findOne({
            where: { id: req.params.id },
            include: [
                {
                    model: User,
                    as: 'LandlordUser',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'username'],
                },
                {
                    model: User,
                    as: 'VerifiedByLandlord',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
        });

        if (!landlord) {
            return res.json({ error: true, message: 'Landlord profile not found' });
        }

        const isOwner = landlord.user_id === req.user.id;
        if (!req?.tenant?.isSuperAdmin && !isOwner) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        res.json(toDocPayload(landlord, req));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', verifyRoles(Roles?.landlord_createRoles), async (req, res) => {
    try {
        const existing = await LandlordProfile.findOne({ where: { user_id: req.user.id } });
        if (existing) {
            return res.json({ error: true, message: 'Landlord profile already exists' });
        }

        const {
            _national_id,
            _business_name,
            _address,
            _city,
            _bio,
            _id_document,
            _ownership_document,
            _authorization_document,
            _ownership_claim,
        } = req.body;

        const ownershipClaim = normalizeOwnershipClaim(_ownership_claim);
        let idDocument = parseImages(_id_document);
        let ownershipDocument = parseImages(_ownership_document);
        let authorizationDocument = parseImages(_authorization_document);

        // Back-compat: single "file" field still maps to national ID document
        const idFile = getUploadedFile(req, 'id_file') || getUploadedFile(req, 'file');
        const ownershipFile = getUploadedFile(req, 'ownership_file');
        const authorizationFile = getUploadedFile(req, 'authorization_file');

        // Checked before anything is uploaded
        const identityError = validateIdentity(_national_id, idDocument, idFile);
        if (identityError) {
            return res.json({ error: true, message: identityError });
        }

        if (idFile) {
            idDocument = await appendUploadedDoc(idDocument, idFile);
        }
        if (ownershipFile) {
            ownershipDocument = await appendUploadedDoc(ownershipDocument, ownershipFile);
        }
        if (authorizationFile) {
            authorizationDocument = await appendUploadedDoc(authorizationDocument, authorizationFile);
        }

        // Keep only the document that matches the claim
        if (ownershipClaim === 'owner') {
            authorizationDocument = [];
        } else if (ownershipClaim === 'authorized') {
            ownershipDocument = [];
        }

        const claimError = validateClaimDocuments(
            ownershipClaim,
            ownershipDocument,
            authorizationDocument
        );
        if (claimError) {
            return res.json({ error: true, message: claimError });
        }

        const landlord = await LandlordProfile.create({
            user_id: req.user.id,
            national_id: String(_national_id).trim(),
            business_name: _business_name || null,
            address: _address || null,
            city: _city || null,
            bio: _bio || null,
            ownership_claim: ownershipClaim,
            id_document: stringifyDocs(idDocument),
            ownership_document: stringifyDocs(ownershipDocument),
            authorization_document: stringifyDocs(authorizationDocument),
            verification_status: 'pending',
            added_by: req.user.id,
            updated_by: req.user.id,
            record_client_id: req?.user?.client ?? req?.tenant?.clientId ?? 1,
            record_company_id: req?.user?.company ?? req?.tenant?.companyId ?? 1,
        });

        await VerificationLog.create({
            entity_type: 'landlord',
            entity_id: landlord.id,
            action: 'submitted',
            notes: 'Landlord identity submitted for verification',
            performed_by: req.user.id,
            record_client_id: landlord.record_client_id,
            record_company_id: landlord.record_company_id,
        });

        await notifyAdmins({
            fromUserId: req.user.id,
            type: 'landlord_pending',
            message: 'A landlord profile was submitted and is pending verification.',
            link: '/landlords',
            io: req.app.locals.io,
        });

        return res.json({ message: 'Successfully Created', id: landlord.id });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/', verifyRoles(Roles?.landlord_saveRoles), async (req, res) => {
    try {
        const {
            id,
            _national_id,
            _business_name,
            _address,
            _city,
            _bio,
            _id_document,
            _ownership_document,
            _authorization_document,
            _ownership_claim,
        } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const landlord = await LandlordProfile.findOne({ where: { id } });
        if (!landlord) {
            return res.json({ error: true, message: 'Landlord profile not found' });
        }

        const isOwner = landlord.user_id === req.user.id;
        if (!req?.tenant?.isSuperAdmin && !isOwner) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        if (_national_id != null) landlord.national_id = String(_national_id).trim();
        if (_business_name != null) landlord.business_name = _business_name;
        if (_address != null) landlord.address = _address;
        if (_city != null) landlord.city = _city;
        if (_bio != null) landlord.bio = _bio;

        const ownershipClaim =
            normalizeOwnershipClaim(_ownership_claim) || landlord.ownership_claim;
        if (ownershipClaim) landlord.ownership_claim = ownershipClaim;

        const idFile = getUploadedFile(req, 'id_file') || getUploadedFile(req, 'file');
        const ownershipFile = getUploadedFile(req, 'ownership_file');
        const authorizationFile = getUploadedFile(req, 'authorization_file');
        let docsChanged = false;

        const identityError = validateIdentity(
            landlord.national_id,
            _id_document ?? landlord.id_document,
            idFile
        );
        if (identityError) {
            return res.json({ error: true, message: identityError });
        }

        if (idFile) {
            landlord.id_document = stringifyDocs(
                await appendUploadedDoc(_id_document ?? landlord.id_document, idFile)
            );
            docsChanged = true;
        } else if (_id_document != null) {
            landlord.id_document = stringifyDocs(parseImages(_id_document));
        }

        if (ownershipClaim === 'owner') {
            if (ownershipFile) {
                landlord.ownership_document = stringifyDocs(
                    await appendUploadedDoc(
                        _ownership_document ?? landlord.ownership_document,
                        ownershipFile
                    )
                );
                docsChanged = true;
            } else if (_ownership_document != null) {
                landlord.ownership_document = stringifyDocs(parseImages(_ownership_document));
            }
            landlord.authorization_document = null;
        } else if (ownershipClaim === 'authorized') {
            if (authorizationFile) {
                landlord.authorization_document = stringifyDocs(
                    await appendUploadedDoc(
                        _authorization_document ?? landlord.authorization_document,
                        authorizationFile
                    )
                );
                docsChanged = true;
            } else if (_authorization_document != null) {
                landlord.authorization_document = stringifyDocs(
                    parseImages(_authorization_document)
                );
            }
            landlord.ownership_document = null;
        }

        const claimError = validateClaimDocuments(
            ownershipClaim,
            landlord.ownership_document,
            landlord.authorization_document
        );
        if (claimError) {
            return res.json({ error: true, message: claimError });
        }

        let requeued = false;
        if (docsChanged && landlord.verification_status === 'verified') {
            landlord.verification_status = 'pending';
            landlord.verified_by = null;
            landlord.verified_at = null;
            requeued = true;
        }

        landlord.updated_by = req.user.id;
        await landlord.save();

        if (requeued) {
            await notifyAdmins({
                fromUserId: req.user.id,
                type: 'landlord_pending',
                message: 'A verified landlord updated documents and needs re-verification.',
                link: '/landlords',
                io: req.app.locals.io,
            });
            await notifyUser({
                toUserId: landlord.user_id,
                fromUserId:
                    Number(req.user.id) === Number(landlord.user_id)
                        ? null
                        : req.user.id,
                type: 'landlord_queued',
                message: 'Your landlord profile was queued for re-verification after document changes.',
                link: '/landlords',
                io: req.app.locals.io,
            });
        }

        return res.json({ message: 'Successfully Updated' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/verify', verifyRoles(Roles?.landlord_verifyRoles), async (req, res) => {
    try {
        const { id, _status, _rejection_reason, _notes } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        if (!['verified', 'rejected'].includes(_status)) {
            return res.json({ error: true, message: 'Status must be verified or rejected' });
        }

        const landlord = await LandlordProfile.findOne({ where: { id } });
        if (!landlord) {
            return res.json({ error: true, message: 'Landlord profile not found' });
        }

        landlord.verification_status = _status;
        landlord.verified_by = req.user.id;
        landlord.verified_at = new Date();
        landlord.rejection_reason = _status === 'rejected' ? (_rejection_reason || '') : null;
        landlord.updated_by = req.user.id;
        await landlord.save();

        await VerificationLog.create({
            entity_type: 'landlord',
            entity_id: landlord.id,
            action: _status === 'verified' ? 'approved' : 'rejected',
            notes: _notes || _rejection_reason || null,
            performed_by: req.user.id,
            record_client_id: landlord.record_client_id,
            record_company_id: landlord.record_company_id,
        });

        await notifyUser({
            toUserId: landlord.user_id,
            fromUserId: req.user.id,
            type: _status === 'verified' ? 'landlord_verified' : 'landlord_rejected',
            message:
                _status === 'verified'
                    ? 'Your landlord profile has been verified. You can now submit properties.'
                    : `Your landlord profile was rejected${_rejection_reason ? `: ${_rejection_reason}` : '.'}`,
            link: '/landlords',
            io: req.app.locals.io,
        });

        return res.json({ message: `Landlord ${_status} successfully` });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
