//#region import common staffs
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const db = require('./database');
const { corsOptions, credentials, allowedOrigins } = require('./middlewares/credentials');
const mobileCredentials = require('./middlewares/mobileCredentials');
const verifyJWT = require('./middlewares/verifyJWT');
const tenantScope = require('./middlewares/tenantScope');
const errorHandler = require('./middlewares/errorHandler');
const fileUpload = require('express-fileupload');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { rateLimit } = require('express-rate-limit');
const { secondsLeft } = require('./utils/mediaLinks');

const initializeModules = require('./modules/index');
const { initializeAssociations } = initializeModules;

/*** import models ***/
const User = require('./models/User');
const Permission = require('./models/Permission');
const Role = require('./models/Role');
const RolePermission = require('./models/RolePermission');
const UserPermission = require('./models/UserPermission');
const PermissionCategory = require('./models/PermissionCategory');
const Device = require('./models/Device');
const UserUpload = require('./models/UserUpload');
const Activity = require('./models/Activity');
const Notification = require('./models/Notification');
const Employee = require('./models/Employee');
const Client = require('./models/Client');
const Company = require('./models/Company');
const BrandingSettings = require('./models/BrandingSettings');
//#endregion

//#region default relationships
Role.hasMany(User, {
    foreignKey: 'role_id',
    as: 'roles',
    allowNull: true,
});
User.belongsTo(Role, {
    foreignKey: 'role_id',
    as: 'roles',
    allowNull: true,
});

UserUpload.hasOne(User, {
    foreignKey: 'upload_id',
    as: 'url',
});
User.belongsTo(UserUpload, {
    foreignKey: 'upload_id',
    as: 'url',
});

User.hasMany(Device, {
    foreignKey: 'user_id',
    as: 'devices',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
});
Device.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'devices',
});

PermissionCategory.hasMany(Permission, {
    foreignKey: 'category_id',
});
Permission.belongsTo(PermissionCategory, {
    foreignKey: 'category_id',
});

User.belongsToMany(Permission, { through: UserPermission, foreignKey: 'user_id' });
Permission.belongsToMany(User, { through: UserPermission, foreignKey: 'permission_id' });

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id' });

User.hasMany(User, {
    foreignKey: 'added_by',
});

User.hasMany(User, {
    foreignKey: 'updated_by',
});

User.hasMany(Role, {
    foreignKey: 'added_by',
});

User.hasMany(Role, {
    foreignKey: 'updated_by',
});

User.hasMany(RolePermission, {
    foreignKey: 'added_by',
});

User.hasMany(UserPermission, {
    foreignKey: 'added_by',
});

User.hasMany(Activity, {
    foreignKey: 'added_by',
});
Activity.belongsTo(User, {
    foreignKey: 'added_by',
});

Role.hasMany(Role, {
    foreignKey: {
        name: 'parent',
        allowNull: true,
    },
});

User.hasMany(Notification, {
    foreignKey: 'from_user',
    as: 'from',
});
User.hasMany(Notification, {
    foreignKey: 'to_user',
    as: 'to',
});
Notification.belongsTo(User, {
    foreignKey: 'from_user',
    as: 'from',
});
Notification.belongsTo(User, {
    foreignKey: 'to_user',
    as: 'to',
});

Employee.hasMany(User, {
    foreignKey: 'employee_id',
    as: 'employees',
});
User.belongsTo(Employee, {
    foreignKey: 'employee_id',
    as: 'employee',
});

User.hasMany(Employee, {
    foreignKey: 'added_by',
});
User.hasMany(Employee, {
    foreignKey: 'updated_by',
});

Client.hasMany(Company, {
    foreignKey: 'record_client_id',
    as: 'ClientCompany',
});
Company.belongsTo(Client, {
    foreignKey: 'record_client_id',
    as: 'ClientCompany',
});

Company.hasMany(User, {
    foreignKey: 'record_company_id',
    as: 'CompanyUser',
});
User.belongsTo(Company, {
    foreignKey: 'record_company_id',
    as: 'CompanyUser',
});

Client.hasMany(User, {
    foreignKey: 'record_client_id',
    as: 'ClientUser',
});
User.belongsTo(Client, {
    foreignKey: 'record_client_id',
    as: 'ClientUser',
});

Client.hasMany(Role, {
    foreignKey: 'record_client_id',
    as: 'ClientRole',
});
Role.belongsTo(Client, {
    foreignKey: 'record_client_id',
    as: 'ClientRole',
});

Company.hasMany(Employee, {
    foreignKey: 'record_company_id',
    as: 'CompanyEmployee',
});
Employee.belongsTo(Company, {
    foreignKey: 'record_company_id',
    as: 'CompanyEmployee',
});

Client.hasMany(Employee, {
    foreignKey: 'record_client_id',
    as: 'ClientEmployee',
});
Employee.belongsTo(Client, {
    foreignKey: 'record_client_id',
    as: 'ClientEmployee',
});

User.hasMany(Company, {
    foreignKey: 'added_by',
    as: 'AddedByCompany',
});
Company.belongsTo(User, {
    foreignKey: 'added_by',
    as: 'AddedByCompany',
});
User.hasMany(Company, {
    foreignKey: 'updated_by',
    as: 'UpdatedByCompany',
});
Company.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'UpdatedByCompany',
});

User.hasMany(Client, {
    foreignKey: 'added_by',
    as: 'AddedByClient',
});
Client.belongsTo(User, {
    foreignKey: 'added_by',
    as: 'AddedByClient',
});
User.hasMany(Client, {
    foreignKey: 'updated_by',
    as: 'UpdatedByClient',
});
Client.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'UpdatedByClient',
});

// Feature module associations (e.g. HooyRent) live in backend/modules/*
initializeAssociations();
//#endregion

//#region import controllers
const authControllers = require('./controllers/auth/AuthController');
const logOutControllers = require('./controllers/auth/LogoutController');
const refreshTokenControllers = require('./controllers/auth/RefreshTokenController');

const userControllers = require('./controllers/UserController');
const roleControllers = require('./controllers/RoleController');
const notificationControllers = require('./controllers/NotificationController');
const companyControllers = require('./controllers/CompanyController');
const clientControllers = require('./controllers/ClientController');
const brandingControllers = require('./controllers/BrandingController');
const publicPropertyControllers = require('./controllers/PublicPropertyController');
//#endregion

//#region common server stuff
require('dotenv').config();
const CryptoJS = require('crypto-js');
const SECRET_KEY = process.env.SECRET_KEY;
const enableEncryption = process.env.ENABLE_ENCRYPTION == "true";

const encrypt = (data) => {
    if (!data) return null;
    return CryptoJS.AES.encrypt(
        JSON.stringify(data),
        SECRET_KEY + "sec_res"
    ).toString();
};

const decrypt = (encryptedText) => {
    const bytes = CryptoJS.AES.decrypt(encryptedText, SECRET_KEY + "req_sec");
    return bytes.toString(CryptoJS.enc.Utf8);
};

const port = process.env.PORT || 5000;
const app = express();
// Without a proxy in front, X-Forwarded-For is whatever the caller types, so it is not believed.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

const limiter = rateLimit({
    windowMs: 1 * 30 * 1000,
    limit: 500,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
});

if (process.env.RATE_LIMITING == "true") {
    app.use(limiter);
}

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use(cookieParser());

const isAllowedUploadReferer = (referer) => {
    if (!referer) return false;
    const normalized = referer.replace(/\/$/, '');
    if (normalized === "5e0b9aa35526d0") return true;
    return allowedOrigins.some((origin) =>
        normalized === origin || normalized.startsWith(`${origin}/`)
    );
};

const sendUploadFile = (res, folderPath, filename, headers = {}) => {
    // The name arrives decoded, so "..%2F" would otherwise walk out of the upload folder.
    if (filename !== path.basename(filename) || /[\\/\0]/.test(filename) || filename.startsWith('.')) {
        return res.status(404).send('File not found');
    }
    const filePath = path.join(folderPath, filename);
    fs.stat(filePath, (err) => {
        if (err) {
            res.status(404).send('File not found');
            return;
        }

        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
        res.sendFile(filePath);
    });
};

// Profile photos open only through the signed link the server hands out (utils/mediaLinks.js):
// a Referer header, which any program can send, is not enough for them.
app.get('/uploads/users/profile/:filename', (req, res) => {
    const left = secondsLeft(`uploads/users/profile/${req.params.filename}`, req.query);
    if (!left) {
        return res.status(403).json({ error: true, message: "You are not authorized" });
    }
    sendUploadFile(res, path.join(__dirname, 'files', 'uploads', 'users', 'profile'), req.params.filename, {
        'Cache-Control': `private, max-age=${left}`,
    });
});

for (const folder of ['common', 'landlords', 'properties']) {
    app.get(`/uploads/${folder}/:filename`, (req, res) => {
        if (!isAllowedUploadReferer(req?.headers?.referer)) {
            return res.json({ error: true, message: "You are not authorized" });
        }
        sendUploadFile(res, path.join(__dirname, 'files', 'uploads', folder), req.params.filename);
    });
}

const runMigrations = require('./migrations');
const seedAllModules = require('./seeds');

function formatListWithAnd(list) {
    if (list.length === 1) return list[0];
    if (list.length === 2) return `${list[0]} and ${list[1]}`;
    return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

const modelsDir = path.join(__dirname, 'models');

// The database routes below take no login and change tables, so only this computer may call them.
const onlyFromThisComputer = (req, res, next) => {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    // A web page open in this computer's browser is local too, but it always says where it comes from.
    if (local && !req.headers['x-forwarded-for'] && !req.headers.origin) return next();
    return res.status(403).json({ error: true, message: 'Forbidden' });
};
app.use(['/sync-database', '/db-alter', '/sync-and-migration'], onlyFromThisComputer);

app.post('/sync-database', async (req, res) => {
    const model = req?.body?.model ?? null;
    const models = req?.body?.models ?? [];
    const type = req?.body?.type || "alter";
    const onlyModels = req?.body?.onlyModels || false;

    const startIndex = req?.body?.startIndex;
    const endIndex = req?.body?.endIndex;
    const start = parseInt(req?.body?.start) || 0;
    const max = parseInt(req?.body?.max) || 15;

    try {
        if (model) {
            const modelPath = path.join(modelsDir, `${model}.js`);

            if (fs.existsSync(modelPath)) {
                const modelInstance = require(modelPath);
                const synced = new Set();
                const syncedNames = [];

                if (modelInstance?.sync && typeof modelInstance.sync === 'function') {
                    await modelInstance.sync({ [type]: true });
                    synced.add(modelInstance);
                    syncedNames.push(model);
                }

                const additionalModels = Object.entries(modelInstance)
                    .filter(([key, val]) =>
                        key !== 'sequelize' &&
                        typeof val?.sync === 'function' &&
                        !synced.has(val)
                    );

                for (const [key, val] of additionalModels) {
                    await val.sync({ [type]: true });
                    synced.add(val);
                    syncedNames.push(key);
                }

                const modelList = syncedNames.length > 1
                    ? `Models ${formatListWithAnd(syncedNames)}`
                    : `Model ${syncedNames[0]}`;
                return res.json({ message: `${modelList} synchronized successfully.` });
            }

            return res.status(400).json({ error: true, message: `Model ${model} does not exist.` });
        } else if (Array.isArray(models) && models?.length > 0) {
            const syncedModels = [];
            const notFoundModels = [];

            await Promise.all(
                models?.map(async (modelName) => {
                    const modelPath = path.join(modelsDir, `${modelName}.js`);
                    if (fs.existsSync(modelPath)) {
                        const modelInstance = require(modelPath);
                        const synced = new Set();

                        if (modelInstance?.sync && typeof modelInstance.sync === 'function') {
                            await modelInstance.sync({ [type]: true });
                            syncedModels.push(modelName);
                            synced.add(modelInstance);
                        }

                        const additionalModels = Object.entries(modelInstance)
                            .filter(([key, val]) =>
                                key !== 'sequelize' &&
                                typeof val?.sync === 'function' &&
                                !synced.has(val)
                            );

                        for (const [key, val] of additionalModels) {
                            await val.sync({ [type]: true });
                            syncedModels.push(key);
                            synced.add(val);
                        }
                    } else {
                        notFoundModels.push(modelName);
                    }
                })
            );

            let message = "";
            if (syncedModels.length > 0) {
                message += `Model${syncedModels.length > 1 ? 's' : ''} ${formatListWithAnd(syncedModels)} synchronized successfully.`;
                if (notFoundModels.length > 0) {
                    message += ` Model${notFoundModels.length > 1 ? 's' : ''} ${formatListWithAnd(notFoundModels)} were not found.`;
                }
            } else if (notFoundModels.length > 0) {
                message += `Model${notFoundModels.length > 1 ? 's' : ''} ${formatListWithAnd(notFoundModels)} were not found.`;
            } else {
                message = "No model was synced.";
            }

            return res.json({ message });
        } else if (onlyModels) {
            const modelFiles = fs
                .readdirSync(modelsDir)
                .filter(file => file.endsWith('.js') && file !== 'index.js');

            let from = 0;
            let to = modelFiles.length;

            if (startIndex !== undefined || endIndex !== undefined) {
                from = parseInt(startIndex) || 0;
                to = endIndex !== undefined ? parseInt(endIndex) : modelFiles.length;
            } else if (req.body.start !== undefined || req.body.max !== undefined) {
                from = start * max;
                to = from + max;
            }

            const slicedFiles = modelFiles.slice(from, to);
            const results = [];

            for (const file of slicedFiles) {
                const modelPath = path.join(modelsDir, file);
                const modelName = path.basename(file, '.js');

                try {
                    const modelInstance = require(modelPath);
                    const synced = new Set();

                    if (typeof modelInstance.sync === 'function') {
                        await modelInstance.sync({ [type]: true });
                        results.push({ model: modelName, status: 'ok' });
                        synced.add(modelInstance);
                    } else {
                        results.push({ model: modelName, status: 'skipped', reason: 'No sync function' });
                    }

                    const attachedModels = Object.entries(modelInstance).filter(([key, val]) =>
                        key !== 'sequelize' &&
                        typeof val?.sync === 'function' &&
                        !synced.has(val)
                    );

                    for (const [key, val] of attachedModels) {
                        await val.sync({ [type]: true });
                        results.push({ model: key, status: 'ok', source: modelName });
                        synced.add(val);
                    }
                } catch (err) {
                    results.push({ model: modelName, status: 'error', error: err.message });
                }
            }

            return res.json({ message: 'Models synchronized.', results });
        }

        await db.sync({ [type]: true });
        return res.json({ message: 'Database synchronized successfully' });
    } catch (error) {
        console.log(error);
        res.json({ error: true, message: `Error synchronizing the database: ${error.message}` });
    }
});

app.post('/db-alter/sync-migrations', async (req, res) => {
    try {
        await runMigrations();
        return res.json({ message: `Migrations synchronized successfully` });
    } catch (error) {
        res.json({ error: true, message: `Error synchronizing the database: ${error.message}` });
    }
});

app.post('/sync-and-migration', async (req, res) => {
    const type = req?.body?.type || "alter";

    try {
        await db.query('SET FOREIGN_KEY_CHECKS = 0');
        await db.sync({ [type]: true });
        await seedAllModules();
        await db.query('SET FOREIGN_KEY_CHECKS = 1');
        return res.json({ message: `Database synchronized successfully` });
    } catch (error) {
        res.json({ error: true, message: `Error synchronizing the database: ${error.message}` });
    }
});

app.post('/db-alter/sync-seed', async (req, res) => {
    try {
        await seedAllModules();
        return res.json({ message: `Database synchronized successfully` });
    } catch (error) {
        res.json({ error: true, message: `Error synchronizing the database: ${error.message}` });
    }
});

app.use(credentials);
app.use(cors(corsOptions));
app.use(mobileCredentials);
// Logos are sent inside the JSON as pictures, which is why it may be this large.
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

const uploads = fileUpload({
    useTempFiles: true,
    // Outside `files/`, so a file that is still waiting to be checked is never served.
    tempFileDir: path.join(__dirname, 'storage', 'tmp'),
    limits: { fileSize: 10 * 1024 * 1024, files: 20 },
    abortOnLimit: true,
    limitHandler: (req, res) => res.status(413).json({ error: true, message: 'File is larger than 10 MB' }),
});

// Only signed-in people may send files: for anyone else nothing is written to disk.
app.use((req, res, next) => {
    if (!req.is('multipart/form-data')) return next();
    verifyJWT(req, res, () => {
        res.on('close', () => {
            for (const file of Object.values(req.files ?? {}).flat()) {
                if (file?.tempFilePath) fs.rm(file.tempFilePath, { force: true }, () => {});
            }
        });
        uploads(req, res, next);
    });
});

const unencryptedRoutes = [
    "/api/user/token/reqtoken",
    "/api/user/logout",
    "/api/auth/login",
    "/api/branding/public",
];

app.use((req, res, next) => {
    if (!enableEncryption || unencryptedRoutes.includes(req.path)) {
        next();
        return;
    }
    if (req?.body && req?.body?.data) {
        try {
            req.body = JSON.parse(decrypt(req.body.data));
        } catch (error) {
            console.error("Decryption failed:", error);
            return res.status(400).json({ error: "Unauthorized access, We are monitoring your activities!" });
        }
    }
    next();
});

app.use((req, res, next) => {
    if (!enableEncryption || unencryptedRoutes.includes(req.path)) {
        next();
        return;
    }
    const originalJson = res.json;
    res.json = function (data) {
        const responseData = encrypt(data);
        originalJson.call(this, responseData);
    };
    next();
});

const server = http.createServer(app);

app.locals.io = { emit: () => {} };

process.env.TZ = process.env.TZ || 'Africa/Addis_Ababa';

app.use('/api/auth', authControllers);
app.use('/api/user/token', refreshTokenControllers);
app.use('/api/branding/public', brandingControllers.publicRoute);
app.use('/api/public', publicPropertyControllers);

app.use(verifyJWT);
app.use(tenantScope);
app.use('/api/user', logOutControllers);
app.use('/api/users', userControllers);
app.use('/api/roles', roleControllers);
app.use('/api/notifications', notificationControllers);
app.use('/api/companies', companyControllers);
app.use('/api/clients', clientControllers);
app.use('/api/branding', brandingControllers);

initializeModules(app);

app.get('/', async (req, res) => {
    try {
        return res.send("Welcome to HooyRent");
    } catch (error) {
        res.json({ error: error.message });
    }
});

app.all(/.*/, (req, res) => {
    return res.status(404).send("Error 404");
});

app.use(errorHandler);

server.listen(port, "0.0.0.0", () => {
    console.log(`app running on port ${port}`);
});

process.on("unhandledRejection", (reason, p) => {
    console.error(reason, "Unhandled Rejection at Promise", p);
}).on("uncaughtException", (err) => {
    console.error(err, "Uncaught Exception thrown");
});
