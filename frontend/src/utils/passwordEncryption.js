import forge from "node-forge/lib/forge";
import "node-forge/lib/pki";
import "node-forge/lib/sha256";
import "node-forge/lib/util";
import { env } from "@/config/env";

/**
 * Passwords leave the browser RSA-encrypted (RSA-OAEP with SHA-256), with the server's public key
 * and a one-time challenge from it: read off the network, a password cannot be read, and a request
 * cannot be sent again. node-forge is used because the browser's own crypto.subtle only works on
 * HTTPS and localhost, and this site is also opened by its address on the local network.
 * The server side is backend/utils/passwordCrypto.js.
 */

/** The fields that hold passwords, by the address they are sent to. */
const PASSWORD_FIELDS = {
  "/api/auth/login": ["password"],
  "/api/auth/register": ["password"],
  "/api/auth/set_new_password": ["newPassword"],
  "/api/users": ["password"],
  "/api/users/profile/update": ["old_password", "password"],
};

const PREFIX = "$enc1$";

export class PasswordEncryptionError extends Error {}

async function fetchKey() {
  const response = await fetch(`${env.apiUrl}/api/auth/password-key`, { credentials: "include", cache: "no-store" });
  const key = response.ok ? await response.json() : null;
  if (!key?.public_key || !key?.challenge) {
    throw new PasswordEncryptionError("The server could not be reached. Please try again.");
  }
  return key;
}

function encryptOne(publicKey, maxBytes, password, challenge) {
  const bytes = forge.util.encodeUtf8(JSON.stringify({ p: password, c: challenge }));
  if (bytes.length > maxBytes) throw new PasswordEncryptionError("Password is too long.");
  const sealed = publicKey.encrypt(bytes, "RSA-OAEP", {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha256.create() },
  });
  return PREFIX + forge.util.encode64(sealed);
}

/**
 * The request with its passwords encrypted, or the request itself when it sends none.
 * Called for every attempt, so a request sent again gets a new challenge.
 */
export async function withEncryptedPasswords(args) {
  const url = typeof args === "string" ? args : args?.url;
  const fields = PASSWORD_FIELDS[url];
  const body = args?.body;
  if (!fields || !body) return args;

  const isForm = body instanceof FormData;
  const read = (field) => (isForm ? body.get(field) : body[field]);
  const present = fields.filter((field) => typeof read(field) === "string" && read(field) !== "");
  if (!present.length) return args;

  const key = await fetchKey();
  const publicKey = forge.pki.publicKeyFromPem(key.public_key);
  const sealed = Object.fromEntries(
    present.map((field) => [field, encryptOne(publicKey, key.max_bytes, read(field), key.challenge)])
  );

  if (!isForm) return { ...args, body: { ...body, ...sealed } };
  const copy = new FormData();
  for (const [name, value] of body.entries()) {
    copy.append(name, name in sealed ? sealed[name] : value);
  }
  return { ...args, body: copy };
}
