import CryptoJS from "crypto-js";

const LOGIN_ENCRYPTION_KEY = "1edwrdkjakjfdk";

export function encryptPayload(value, key = LOGIN_ENCRYPTION_KEY) {
  if (value == null) return null;
  return CryptoJS.AES.encrypt(String(value), key).toString();
}

export function encryptLoginCredentials(credentials) {
  return {
    data: encryptPayload(JSON.stringify(credentials)),
  };
}
