import { API_URL, APP_HEADERS } from "./config";
import { sealPasswords } from "./passwords";

const TIMEOUT_MS = 15000;
export const UNREACHABLE =
  "Cannot reach the server. Check that the phone and the computer are on the same Wi-Fi.";

let session = null;
let onSessionChange = () => {};
let onSessionEnded = () => {};

/**
 * Keeps the tokens used by every request; `listener` saves them when they change and
 * `ended` is told when the server no longer accepts them.
 */
export function bindSession(value, listener, ended = () => {}) {
  session = value;
  onSessionChange = listener;
  onSessionEnded = ended;
}

async function send(path, { method = "GET", body, token } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...APP_HEADERS,
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    return { status: response.status, data };
  } catch {
    throw new Error(UNREACHABLE);
  } finally {
    clearTimeout(timer);
  }
}

let renewing = null;

/** One renewal at a time, however many requests are waiting for it. */
function refresh() {
  renewing ??= askForToken().finally(() => {
    renewing = null;
  });
  return renewing;
}

/** Asks for a new access token now, and with it what this person is allowed to do. */
export const renew = () => (session ? refresh() : Promise.resolve(false));

async function askForToken() {
  const { status, data } = await send("/api/user/token/reqtoken", {
    method: "POST",
    // `rotate`: this app keeps the new refresh token the server then gives (each one works once).
    body: { token: session.refreshToken, rotate: true },
  });
  if (status === 200 && data?.accessToken) {
    session = {
      ...session,
      accessToken: data.accessToken,
      refreshToken: data.rt || session.refreshToken,
      user: data.user ?? session.user,
    };
    onSessionChange(session);
    return true;
  }
  // Refused: the session ran out, was ended elsewhere, or the account was closed.
  if (status === 401 || status === 403) {
    session = null;
    onSessionChange(null);
    onSessionEnded();
    return false;
  }
  // Anything else is the server having a bad moment: the person stays signed in.
  throw new Error("The server had a problem. Try again in a moment.");
}

/**
 * Sends a file. XMLHttpRequest is used because it reads the file straight from the phone,
 * which the global fetch of this Expo version may not.
 */
export async function upload(path, form, method = "PUT") {
  if (!session?.accessToken) await renew();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${API_URL}${path}`);
    for (const [name, value] of Object.entries(APP_HEADERS)) xhr.setRequestHeader(name, value);
    if (session?.accessToken) xhr.setRequestHeader("Authorization", `Bearer ${session.accessToken}`);
    xhr.timeout = 60000;
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // Not an answer from the server's API.
      }
      if (xhr.status < 400 && data && !data.error) resolve(data);
      else reject(new Error(typeof data?.message === "string" ? data.message : "Something went wrong"));
    };
    xhr.onerror = xhr.ontimeout = () => reject(new Error(UNREACHABLE));
    xhr.send(form);
  });
}

/** The server's public key and a one-time challenge, for encrypting a password before it is sent. */
async function passwordKey() {
  const { status, data } = await send("/api/auth/password-key");
  if (status !== 200) throw new Error("Something went wrong");
  return data;
}

/** Calls the server and returns its data, or throws with the server's message. */
export async function request(path, options = {}) {
  // Passwords are encrypted for each attempt: a challenge works only once.
  const attempt = async () =>
    send(path, { ...options, body: await sealPasswords(path, options.body, passwordKey), token: session?.accessToken });

  let { status, data } = await attempt();

  // 403: the access token has expired. 401: none yet, because only the refresh token is stored.
  if ((status === 401 || status === 403) && session) {
    if (await refresh()) ({ status, data } = await attempt());
  }

  if (status >= 400 || data?.error) {
    throw new Error(typeof data?.message === "string" ? data.message : "Something went wrong");
  }
  return data;
}
