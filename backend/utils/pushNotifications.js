const { Op } = require('sequelize');
const PushToken = require('../models/PushToken');

/**
 * Push notifications: each saved notification also goes to the phones of the person it is for,
 * through Expo's push service (which hands it to Firebase), so it arrives while the app is closed.
 * The phone shows the text as it is sent, so the server translates it for a phone set to Somali.
 */
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH = 100; // Expo takes at most 100 messages in one request.
const CHANNEL = 'default'; // The app's Android notification channel.
// Longer than the 10 s Node waits for a connection, so a failed connection is tried again.
const TIMEOUT_MS = 30000;
const MAX_TOKENS_PER_USER = 5;

const TOKEN_PATTERN = /^Expo(nent)?PushToken\[[^\]\s]{10,200}\]$/;
const LANGUAGES = ['en', 'so'];

// An app runtime is its app version, such as 1.1.3.
const RUNTIME_PATTERN = /^[0-9A-Za-z.-]{1,20}$/;

const isPushToken = (token) => typeof token === 'string' && TOKEN_PATTERN.test(token);
const pickLanguage = (language) => (LANGUAGES.includes(language) ? language : 'en');
const isRuntime = (runtime) => typeof runtime === 'string' && RUNTIME_PATTERN.test(runtime);
const pickRuntime = (runtime) => (isRuntime(runtime) ? runtime : null);

// The website's and the app's Somali words, with the website's translator. When the frontend
// or the app is not next to the server, the notification is sent in English.
let somali;
function toSomali(text) {
  if (somali === undefined) {
    try {
      const { setDictionary, translate } = require('../../frontend/src/i18n/translate.js');
      setDictionary({
        ...require('../../frontend/src/i18n/so.json'),
        ...require('../../mobile/src/so.app.json'),
      });
      somali = translate;
    } catch (err) {
      console.error('Push notifications: Somali words not found, sending English:', err?.message || err);
      somali = null;
    }
  }
  return somali ? somali(text) : text;
}

/** Keeps a phone's token for this person: a phone that changes account moves to the new one. */
async function savePushToken({ userId, token, language, runtime }) {
  const fields = { user_id: userId, language: pickLanguage(language), runtime: pickRuntime(runtime) };
  const existing = await PushToken.findOne({ where: { token } });
  if (existing) {
    existing.set(fields);
    existing.changed('updatedAt', true);
    await existing.save();
  } else {
    await PushToken.create({ ...fields, token });
  }

  // Only the newest few phones of one person are kept.
  const extra = await PushToken.findAll({
    where: { user_id: userId },
    order: [['updatedAt', 'DESC'], ['id', 'DESC']],
    offset: MAX_TOKENS_PER_USER,
    attributes: ['id'],
  });
  if (extra.length) {
    await PushToken.destroy({ where: { id: { [Op.in]: extra.map((row) => row.id) } } });
  }
}

/** Forgets a phone, for example when its person logs out. Only that person's own phone. */
async function removePushToken({ userId, token }) {
  return PushToken.destroy({ where: { token, user_id: userId } });
}

// Errors that happen before the request leaves the server: trying again cannot send twice.
const NOT_CONNECTED = new Set([
  'UND_ERR_CONNECT_TIMEOUT',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
]);
const RETRY_AFTER_MS = [2000, 5000, 10000, 20000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function post(body) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'accept-encoding': 'gzip, deflate',
          'content-type': 'application/json',
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      const code = err?.cause?.code;
      if (!NOT_CONNECTED.has(code) || attempt >= RETRY_AFTER_MS.length) throw err;
      await wait(RETRY_AFTER_MS[attempt]);
    }
  }
}

async function sendBatch(messages) {
  const response = await post(JSON.stringify(messages));
  const answer = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(answer?.data)) {
    throw new Error(`Expo push answered ${response.status}`);
  }

  // A phone that uninstalled the app, or turned notifications off for it, is forgotten.
  const gone = [];
  answer.data.forEach((ticket, index) => {
    if (ticket?.status !== 'error') return;
    if (ticket.details?.error === 'DeviceNotRegistered') gone.push(messages[index].to);
    else console.error('Push notification refused:', ticket.details?.error || ticket.message);
  });
  if (gone.length) await PushToken.destroy({ where: { token: { [Op.in]: gone } } });
}

/**
 * Sends one notification to every phone of the person it is for.
 * Never throws: a push that fails must not break what made the notification.
 */
async function pushNotification(notification) {
  try {
    const userId = notification?.to_user;
    if (!userId || !notification.message) return;
    const phones = await PushToken.findAll({ where: { user_id: userId } });
    if (!phones.length) return;

    const messages = phones.map((phone) => ({
      to: phone.token,
      title: 'HooyRent',
      body: phone.language === 'so' ? toSomali(notification.message) : notification.message,
      data: { notificationId: notification.id, link: notification.link || null },
      channelId: CHANNEL,
      priority: 'high',
      sound: 'default',
    }));
    for (let start = 0; start < messages.length; start += BATCH) {
      await sendBatch(messages.slice(start, start + BATCH));
    }
  } catch (err) {
    console.error('Push notification failed:', err?.cause?.code || err?.message || err);
  }
}

const UPDATE_TITLE = 'HooyRent update';
const UPDATE_BODY = 'A new version of the app is ready. Open the app to get it.';

/**
 * Tells the phones of one app runtime that a new version has been published, so it is known
 * while the app is closed. Opening the app brings the version in. A phone whose app has not said
 * its runtime (before this was added, all of them 1.1.3) is told as well.
 * Gives the number of phones it was sent to; throws when Expo cannot be reached.
 */
async function announceUpdate({ runtime }) {
  if (!isRuntime(runtime)) throw new Error(`Not an app runtime: ${runtime}`);
  const phones = await PushToken.findAll({
    where: { [Op.or]: [{ runtime }, { runtime: null }] },
  });
  const messages = phones.map((phone) => {
    const say = phone.language === 'so' ? toSomali : (text) => text;
    return {
      to: phone.token,
      title: say(UPDATE_TITLE),
      body: say(UPDATE_BODY),
      data: { type: 'update', runtime },
      channelId: CHANNEL,
      priority: 'high',
      sound: 'default',
    };
  });
  for (let start = 0; start < messages.length; start += BATCH) {
    await sendBatch(messages.slice(start, start + BATCH));
  }
  return messages.length;
}

module.exports = {
  isPushToken,
  savePushToken,
  removePushToken,
  pushNotification,
  announceUpdate,
  toSomali,
};
