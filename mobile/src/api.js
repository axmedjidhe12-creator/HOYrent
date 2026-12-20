import { API_URL, APP_HEADERS } from "./config";

const TIMEOUT_MS = 15000;
export const UNREACHABLE =
  "Cannot reach the server. Check that the phone and the computer are on the same Wi-Fi.";

let session = null;
let onSessionChange = () => {};

/** Keeps the tokens used by every request; `listener` saves them when they change. */
export function bindSession(value, listener) {
  session = value;
  onSessionChange = listener;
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

async function refresh() {
  const { status, data } = await send("/api/user/token/reqtoken", {
    method: "POST",
    body: { token: session.refreshToken },
  });
  if (status !== 200 || !data?.accessToken) return false;
  session = { ...session, accessToken: data.accessToken, user: data.user ?? session.user };
  onSessionChange(session);
  return true;
}

/** Calls the server and returns its data, or throws with the server's message. */
export async function request(path, options = {}) {
  let { status, data } = await send(path, { ...options, token: session?.accessToken });

  // 403: the access token has expired. 401: none yet, because only the refresh token is stored.
  if ((status === 401 || status === 403) && session) {
    if (await refresh()) {
      ({ status, data } = await send(path, { ...options, token: session.accessToken }));
    } else {
      session = null;
      onSessionChange(null);
    }
  }

  if (status >= 400 || data?.error) {
    throw new Error(typeof data?.message === "string" ? data.message : "Something went wrong");
  }
  return data;
}
