// Creates the RSA keys for passwords (storage/keys) when they do not exist. An existing key is never replaced:
// a new storage key would lock everyone out. Back the folder up: without it nobody can log in.
require('dotenv').config({ quiet: true });
const { ensureKeys } = require('../utils/passwordCrypto');

const created = ensureKeys();
console.log(created.length ? `Created:\n${created.join('\n')}\nBack these files up somewhere safe.` : 'Both password keys already exist. Nothing was changed.');
