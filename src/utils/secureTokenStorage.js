/**
 * Secure token storage bootstrap for SavoryOps AdminPanel.
 * - Moves Admin JWT out of persistent localStorage into sessionStorage and scrubs localStorage.
 * - Synchronizes active session tokens across tabs via BroadcastChannel.
 * - Injects `credentials: "include"` on API requests so the backend HttpOnly `admin_token` cookie
 *   authenticates across tabs and browser restarts cleanly.
 */

const COOKIE_SESSION_MARKER = "cookie_session";
const AUTH_SYNC_CHANNEL = "savoryops_admin_auth_sync";
export const AUTH_SESSION_SYNCED_EVENT = "savoryops:admin-session-synced";
export const AUTH_SESSION_CLEARED_EVENT = "savoryops:admin-session-cleared";

let syncConfig = {
  adminTokenKey: "savoryopsadmin_token",
};
let authChannel = null;

const getActiveTokenEntry = () => {
  if (typeof window === "undefined") return null;
  const key = syncConfig.adminTokenKey;
  if (!key) return null;
  const val = window.sessionStorage.getItem(key);
  return val ? { key, token: val } : null;
};

export const requestAuthSessionSync = () => {
  try {
    if (authChannel) {
      authChannel.postMessage({ type: "REQUEST_SESSION" });
    }
  } catch {
    /* ignore BroadcastChannel errors */
  }
};

const isExternalRequestUrl = (url = "") =>
  url.includes("googleapis.com") ||
  url.includes("google.com") ||
  url.includes("firebase") ||
  url.includes("razorpay.com") ||
  url.includes("amazonaws.com") ||
  url.includes("stripe.com") ||
  url.includes("paypal.com");

const isBackendRequest = (url = "", backendUrl = "") => {
  if (!url) return false;
  if (isExternalRequestUrl(url)) return false;
  if (backendUrl && url.startsWith(backendUrl)) return true;
  return !/^https?:\/\//i.test(url);
};

export const initSecureTokenStorage = ({
  adminTokenKey = "savoryopsadmin_token",
  backendUrl = "",
} = {}) => {
  if (typeof window === "undefined") return;

  syncConfig = { adminTokenKey };
  const tokenKeys = new Set([adminTokenKey].filter(Boolean));

  const setupBroadcastSync = () => {
    if (authChannel || typeof BroadcastChannel === "undefined") return;
    try {
      authChannel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      authChannel.onmessage = (event) => {
        const msg = event?.data;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "REQUEST_SESSION") {
          const entry = getActiveTokenEntry();
          if (entry) {
            authChannel.postMessage({ type: "SESSION_SYNC", ...entry });
          }
          return;
        }

        if (msg.type === "SESSION_SYNC" && msg.key && msg.token && tokenKeys.has(msg.key)) {
          if (!window.sessionStorage.getItem(msg.key)) {
            window.sessionStorage.setItem(msg.key, String(msg.token));
          }
          window.dispatchEvent(new CustomEvent(AUTH_SESSION_SYNCED_EVENT, { detail: msg }));
          return;
        }

        if (msg.type === "SESSION_CLEARED") {
          for (const k of tokenKeys) {
            window.sessionStorage.removeItem(k);
          }
          window.dispatchEvent(new CustomEvent(AUTH_SESSION_CLEARED_EVENT));
        }
      };
    } catch {
      authChannel = null;
    }
  };

  setupBroadcastSync();

  try {
    const rawGet = Storage.prototype.getItem.bind(window.localStorage);
    const rawRemove = Storage.prototype.removeItem.bind(window.localStorage);

    for (const key of tokenKeys) {
      const legacyVal = rawGet(key);
      if (legacyVal) {
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, legacyVal);
        }
        rawRemove(key);
      }
    }

    if (!window.__savoryopsAdminStorageProxied) {
      window.__savoryopsAdminStorageProxied = true;
      const origProtoGet = Storage.prototype.getItem;
      const origProtoSet = Storage.prototype.setItem;
      const origProtoRemove = Storage.prototype.removeItem;

      Storage.prototype.getItem = function (key) {
        if (this === window.localStorage && tokenKeys.has(key)) {
          return window.sessionStorage.getItem(key);
        }
        return origProtoGet.call(this, key);
      };

      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && tokenKeys.has(key)) {
          rawRemove(key);
          const strVal = String(value);
          const res = window.sessionStorage.setItem(key, strVal);
          try {
            if (authChannel) {
              authChannel.postMessage({ type: "SESSION_SYNC", key, token: strVal });
            }
          } catch {
            /* ignore BroadcastChannel errors */
          }
          return res;
        }
        return origProtoSet.call(this, key, value);
      };

      Storage.prototype.removeItem = function (key) {
        if (this === window.localStorage && tokenKeys.has(key)) {
          rawRemove(key);
          window.sessionStorage.removeItem(key);
          try {
            if (authChannel) {
              authChannel.postMessage({ type: "SESSION_CLEARED" });
            }
          } catch {
            /* ignore BroadcastChannel errors */
          }
          return undefined;
        }
        return origProtoRemove.call(this, key);
      };
    }

    if (!getActiveTokenEntry()) {
      requestAuthSessionSync();
    }
  } catch {
    /* ignore storage proxy errors */
  }

  try {
    if (window.__savoryopsAdminFetchWrapped) return;
    window.__savoryopsAdminFetchWrapped = true;

    const baseFetch = window.fetch.bind(window);
    window.fetch = function (resource, config = {}) {
      try {
        const url =
          typeof resource === "string"
            ? resource
            : resource && resource.url
              ? resource.url
              : "";

        if (!isBackendRequest(url, backendUrl)) {
          return baseFetch(resource, config);
        }

        const nextConfig = { ...config };
        if (!nextConfig.credentials) {
          nextConfig.credentials = "include";
        }

        let headers = nextConfig.headers;
        if (headers instanceof Headers) {
          const auth = headers.get("Authorization");
          if (
            auth &&
            (auth.includes(COOKIE_SESSION_MARKER) ||
              auth === "Bearer null" ||
              auth === "Bearer undefined")
          ) {
            headers.delete("Authorization");
          }
        } else if (Array.isArray(headers)) {
          headers = headers.filter(([k, v]) => {
            if (!k || k.toLowerCase() !== "authorization") return true;
            return !(
              typeof v === "string" &&
              (v.includes(COOKIE_SESSION_MARKER) ||
                v === "Bearer null" ||
                v === "Bearer undefined")
            );
          });
        } else if (headers && typeof headers === "object") {
          const nextHeaders = { ...headers };
          const authKey = Object.keys(nextHeaders).find(
            (k) => k.toLowerCase() === "authorization"
          );
          if (authKey) {
            const authVal = String(nextHeaders[authKey] || "");
            if (
              authVal.includes(COOKIE_SESSION_MARKER) ||
              authVal === "Bearer null" ||
              authVal === "Bearer undefined"
            ) {
              delete nextHeaders[authKey];
            }
          }
          headers = nextHeaders;
        }

        return baseFetch(resource, {
          ...nextConfig,
          headers,
        });
      } catch {
        return baseFetch(resource, config);
      }
    };
  } catch {
    /* ignore fetch wrapper errors */
  }
};
