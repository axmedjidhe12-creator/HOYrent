const express = require('express');
const fs = require('fs');
const route = express.Router();
const LandlordProfile = require('../models/LandlordProfile');
const User = require('../models/User');
const VerificationLog = require('../models/VerificationLog');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { canReviewLandlord, landlordListWhere } = require('../utils/rentalScopeHelpers');
const { resolveMediaUrl } = require('../utils/r2Storage');
const { getUpload, savePrivateFile, sendPrivateFile, removePrivateFile } = require('../utils/hr/hrFiles');
const { notifyUser, notifyAdmins, NOTIFY } = require('../utils/notificationHelpers');

const DOCUMENT_FIELDS = ['id_document', 'ownership_document', 'authorization_document'];

const parseDocs = (value) => {
    if (!value) return [];
    try {
        const docs = typeof value === 'string' ? JSON.parse(value) : value;
        return Array.isArray(docs) ? docs : [];
    } catch {
        return [];
    }
};

/**
 * Document details for the browser. Files in private storage are named by the
 * route that serves them; their storage key stays on the server. Documents
 * uploaded to R2 before private storage existed keep their link.
 */
const describeDocs = (req, landlord, field) =>
    parseDocs(landlord[field]).map((doc, index) => {
        if (doc?.type !== 'private') {
            return { ...doc, filepath: resolveMediaUrl(doc?.filepath, req) };
        }
        return {
            filename: doc.filename,
            mimetype: doc.mimetype,
            size: doc.size,
            type: doc.type,
            download_path: `/api/landlords/${landlord.id}/documents/${field}/${index}`,
        };
    });

const toDocPayload = (landlord, req) => ({
    ...landlord.toJSON(),
    ...Object.fromEntries(DOCUMENT_FIELDS.map((field) => [field, describeDocs(req, landlord, field)])),
});

/** The upload folder is inside the public one: leave nothing there, whatever the outcome. */
const discardTempFiles = (req, res, next) => {
    res.on('close', () => {
        for (const file of Object.values(req.files ?? {}).flat()) {
            if (file?.tempFilePath) fs.rm(file.tempFilePath, { force: true }, () => {});
        }
    });
    next();
};

const getUploads = (req) => ({
    // Back-compat: a single "file" is the national ID document
    id_document: getUpload(req, 'id_file') || getUpload(req, 'file'),
    ownership_document: getUpload(req, 'ownership_file'),
    authorization_document: getUpload(req, 'authorization_file'),
});

/** Store the file privately and return the stored list with it added. */
const appendUploadedDoc = async (existingValue, file, savedKeys) => {
    const docs = parseDocs(existingValue);
    if (!file) return docs;
    const saved = await savePrivateFile(file, 'landlords');
    savedKeys.push(saved.storage_key);
    return [
        ...docs,
        {
            filename: saved.original_name,
            mimetype: saved.mimetype,
            size: saved.size,
            type: 'private',
            key: saved.storage_key,
        },
    ];
};

const privateKeys = (landlord) =>
    DOCUMENT_FIELDS.flatMap((field) => parseDocs(landlord[field]))
        .filter((doc) => doc?.type === 'private')
        .map((doc) => doc.key);

const stringifyDocs = (docs) => (docs?.length ? JSON.stringify(docs) : null);

const normalizeOwnershipClaim = (value) => {
    if (value === 'owner' || value === 'authorized') return value;
    return null;
};

/** `docs` are the stored ones and `uploads` the new files, both by document field. */
const validateProfile = (nationalId, claim, docs, uploads) => {
    const missing = (field) => !uploads[field] && !parseDocs(docs[field]).length;
    if (!String(nationalId ?? '').trim()) {
        return 'National ID number is required';
    }
    if (missing('id_document')) {
        return 'National ID document is required';
    }
    if (!claim) {
        return 'Select whether you own the property or are authorized to manage it';
    }
    if (claim === 'owner' && missing('ownership_document')) {
        return 'Property ownership document is required when you own the property';
    }
    if (claim === 'authorized' && missing('authorization_document')) {
        return 'Authorization document is required when you manage the property on behalf of the owner';
    }
    return null;
};

route.get('/', verifyRoles(Roles?.landlord_findAllRoles), async (req, res) => {
    try {
        let query = LandlordProfile.scope(['nonArchivedActive']);
        const where = landlordListWhere(req);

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
            order: [['id', 'DESC']],
        });

        // Whoever still waits for an answer comes first, the newest at the top; the verified come last.
        const STATUS_RANK = { pending: 0, rejected: 1, verified: 3 };
        const rank = (landlord) => STATUS_RANK[landlord.verification_status] ?? 2;
        const sorted = [...landlords].sort(
            (a, b) =>
                rank(a) - rank(b) ||
                new Date(b.createdAt) - new Date(a.createdAt) ||
                b.id - a.id
        );

        res.json(sorted.map((landlord) => toDocPayload(landlord, req)));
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
        if (!isOwner && !canReviewLandlord(req, landlord)) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        res.json(toDocPayload(landlord, req));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

/** Only the landlord and the people who verify landlords may open a document. */
route.get('/:id/documents/:field/:index', verifyRoles(Roles?.landlord_findOneRoles), async (req, res) => {
    try {
        const { id, field, index } = req.params;
        const landlord = await LandlordProfile.findOne({ where: { id } });
        if (!landlord || (landlord.user_id !== req.user.id && !canReviewLandlord(req, landlord))) {
            return res.status(403).json({ error: true, message: 'You are not authorized!' });
        }
        const doc = DOCUMENT_FIELDS.includes(field) ? parseDocs(landlord[field])[Number(index)] : null;
        if (doc?.type !== 'private') {
            return res.status(404).json({ error: true, message: 'Document not found' });
        }
        sendPrivateFile(res, doc.key, doc.filename, doc.mimetype);
    } catch (e) {
        res.status(e?.status || 500).json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', discardTempFiles, verifyRoles(Roles?.landlord_createRoles), async (req, res) => {
    const savedKeys = [];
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
            _ownership_claim,
        } = req.body;

        const ownershipClaim = normalizeOwnershipClaim(_ownership_claim);
        const uploads = getUploads(req);
        const invalid = validateProfile(_national_id, ownershipClaim, {}, uploads);
        if (invalid) {
            return res.json({ error: true, message: invalid });
        }

        // Keep only the document that matches the claim
        const claimField = ownershipClaim === 'owner' ? 'ownership_document' : 'authorization_document';
        const idDocument = await appendUploadedDoc(null, uploads.id_document, savedKeys);
        const claimDocument = await appendUploadedDoc(null, uploads[claimField], savedKeys);

        const landlord = await LandlordProfile.create({
            user_id: req.user.id,
            national_id: String(_national_id).trim(),
            business_name: _business_name || null,
            address: _address || null,
            city: _city || null,
            bio: _bio || null,
            ownership_claim: ownershipClaim,
            id_document: stringifyDocs(idDocument),
            [claimField]: stringifyDocs(claimDocument),
            verification_status: 'pending',
            added_by: req.user.id,
            updated_by: req.user.id,
            record_client_id: req?.user?.client ?? req?.tenant?.clientId ?? 1,
            record_company_id: req?.user?.company ?? req?.tenant?.companyId ?? 1,
        });

        savedKeys.length = 0; // the profile owns the files now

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
            permissions: NOTIFY.landlords,
            message: 'A landlord profile was submitted and is pending verification.',
            link: '/landlords',
            io: req.app.locals.io,
        });

        return res.json({ message: 'Successfully Created', id: landlord.id });
    } catch (e) {
        savedKeys.forEach(removePrivateFile);
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/', discardTempFiles, verifyRoles(Roles?.landlord_saveRoles), async (req, res) => {
    const savedKeys = [];
    try {
        const {
            id,
            _national_id,
            _business_name,
            _address,
            _city,
            _bio,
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

        const uploads = getUploads(req);
        const invalid = validateProfile(landlord.national_id, ownershipClaim, landlord, uploads);
        if (invalid) {
            return res.json({ error: true, message: invalid });
        }

        const previousKeys = privateKeys(landlord);
        const claimField = ownershipClaim === 'owner' ? 'ownership_document' : 'authorization_document';
        const otherField = ownershipClaim === 'owner' ? 'authorization_document' : 'ownership_document';
        for (const field of ['id_document', claimField]) {
            landlord[field] = stringifyDocs(
                await appendUploadedDoc(landlord[field], uploads[field], savedKeys)
            );
        }
        landlord[otherField] = null;
        const docsChanged = savedKeys.length > 0;

        let requeued = false;
        if (docsChanged && landlord.verification_status === 'verified') {
            landlord.verification_status = 'pending';
            landlord.verified_by = null;
            landlord.verified_at = null;
            requeued = true;
        }

        // A landlord who was turned down and sends the profile again goes back in the queue.
        let resubmitted = false;
        if (isOwner && landlord.verification_status === 'rejected') {
            landlord.verification_status = 'pending';
            landlord.rejection_reason = null;
            landlord.verified_by = null;
            landlord.verified_at = null;
            resubmitted = true;
        }

        landlord.updated_by = req.user.id;
        await landlord.save();
        savedKeys.length = 0; // the profile owns the files now

        const currentKeys = privateKeys(landlord);
        previousKeys.filter((key) => !currentKeys.includes(key)).forEach(removePrivateFile);

        if (requeued) {
            await notifyAdmins({
                fromUserId: req.user.id,
                type: 'landlord_pending',
                permissions: NOTIFY.landlords,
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

        if (resubmitted) {
            await VerificationLog.create({
                entity_type: 'landlord',
                entity_id: landlord.id,
                action: 'submitted',
                notes: 'Landlord corrected the profile and sent it for verification again',
                performed_by: req.user.id,
                record_client_id: landlord.record_client_id,
                record_company_id: landlord.record_company_id,
            });
            await notifyAdmins({
                fromUserId: req.user.id,
                type: 'landlord_pending',
                permissions: NOTIFY.landlords,
                message: 'A landlord who was rejected sent the profile again and is pending verification.',
                link: '/landlords',
                io: req.app.locals.io,
            });
        }

        return res.json({ message: 'Successfully Updated' });
    } catch (e) {
        savedKeys.forEach(removePrivateFile);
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
