import forge from "node-forge/lib/forge";
import "node-forge/lib/pki";
import "node-forge/lib/pkcs1";
import "node-forge/lib/random";
import "node-forge/lib/sha256";
import "node-forge/lib/util";
import { requireOptionalNativeModule } from "expo";

/**
 * Passwords leave the app RSA-encrypted (RSA-OAEP with SHA-256), with the server's public key and
 * a one-time challenge from it, like the website does (frontend/src/utils/passwordEncryption.js;
 * the server side is backend/utils/passwordCrypto.js).
 *
 * OAEP needs random bytes. They come from the phone's secure source when the app has one: the
 * browser preview always, the phone once an APK with expo-crypto is installed. Apps installed
 * before that use node-forge's own generator, which is weaker but still keeps the password unreadable.
 */

/** The fields that hold passwords, by the address they are sent to. */
const PASSWORD_FIELDS = {
  "/api/auth/login": ["password"],
  "/api/auth/register": ["password"],
  "/api/auth/set_new_password": ["newPassword"],
  "/api/users/profile/update": ["old_password", "password"],
};

const PREFIX = "$enc1$";
const nativeCrypto = requireOptionalNativeModule("ExpoCrypto");

/** Whether this app has a secure source of random bytes. */
export const strongRandom = Boolean(globalThis.crypto?.getRandomValues || nativeCrypto);

function randomBytes(count) {
  const out = new Uint8Array(count);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(out);
  else if (typeof nativeCrypto?.getRandomValues === "function") nativeCrypto.getRandomValues(out);
  else if (typeof nativeCrypto?.getRandomBytes === "function") out.set(nativeCrypto.getRandomBytes(count));
  else return forge.random.getBytesSync(count);
  return String.fromCharCode(...out);
}

function seal(publicKey, maxBytes, password, challenge) {
  const bytes = forge.util.encodeUtf8(JSON.stringify({ p: password, c: challenge }));
  if (bytes.length > maxBytes) throw new Error("Password is too long.");
  const md = forge.md.sha256.create();
  const encoded = forge.pkcs1.encode_rsa_oaep(publicKey, bytes, {
    md,
    mgf1: { md: forge.md.sha256.create() },
    seed: randomBytes(md.digestLength),
  });
  return PREFIX + forge.util.encode64(publicKey.encrypt(encoded, "RAW"));
}

/**
 * The body with its passwords encrypted, or the body itself when the address takes none.
 * `getKey` asks the server for its public key and a challenge; it is called for every attempt.
 */
export async function sealPasswords(path, body, getKey) {
  const fields = PASSWORD_FIELDS[path];
  if (!fields || !body) return body;
  const present = fields.filter((field) => typeof body[field] === "string" && body[field] !== "");
  if (!present.length) return body;

  const key = await getKey();
  if (!key?.public_key || !key?.challenge) throw new Error("Something went wrong");
  const publicKey = forge.pki.publicKeyFromPem(key.public_key);
  const sealed = Object.fromEntries(
    present.map((field) => [field, seal(publicKey, key.max_bytes, body[field], key.challenge)])
  );
  return { ...body, ...sealed };
}
