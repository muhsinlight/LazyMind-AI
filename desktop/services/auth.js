/**
 * Authentication Service
 * 
 * Manages in-memory access/refresh tokens and handles token refresh
 * and re-login flows. Token persistence is delegated to credential-store.js.
 * 
 * IMPORTANT: This service NO LONGER reads passwords from config.json.
 * All credential operations go through the OS-native credential vault.
 */
const axios = require('axios');
const { consoleLog } = require('./logger');
const credentialStore = require('./credential-store');

let accessToken = null;
let refreshToken = null;

/**
 * Initialize auth state from the OS credential vault.
 * Called on startup to restore a previous session without re-entering credentials.
 * 
 * @param {string} apiUrl - The backend API URL
 * @returns {Promise<boolean>} Whether a valid session was restored
 */
async function initFromCredentialStore(apiUrl) {
  const stored = await credentialStore.getStoredTokens();

  if (!stored.accessToken && !stored.refreshToken) {
    return false;
  }

  // Try the access token first
  if (stored.accessToken) {
    accessToken = stored.accessToken;
    refreshToken = stored.refreshToken;

    // Validate the access token with a lightweight API call
    try {
      await axios.get(`${apiUrl}/auth/profile`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 5000,
      });
      consoleLog('[ok] Session restored from OS credential vault.');
      return true;
    } catch (err) {
      // Access token expired, try refresh
      consoleLog('[auth] Stored access token expired. Attempting refresh...');
    }
  }

  // Try refreshing using the stored refresh token
  if (stored.refreshToken) {
    refreshToken = stored.refreshToken;
    const refreshed = await attemptTokenRefresh(apiUrl);
    if (refreshed) {
      consoleLog('[ok] Session restored via token refresh.');
      return true;
    }
  }

  // All stored tokens are invalid - user needs to re-login
  consoleLog('[warn] Stored session expired. Re-authentication required.');
  await credentialStore.clearAllCredentials();
  accessToken = null;
  refreshToken = null;
  return false;
}

/**
 * Attempt to refresh the access token using the stored refresh token.
 * On success, persists the new tokens to the OS credential vault.
 * 
 * @param {string} apiUrl - The backend API URL
 * @returns {Promise<{accessToken: string, refreshToken: string}|null>}
 */
async function attemptTokenRefresh(apiUrl) {
  if (!refreshToken) return null;
  try {
    const res = await axios.post(`${apiUrl}/auth/refresh`, { refreshToken });
    const payload = res.data && res.data.success ? res.data.data : res.data;
    if (payload && payload.accessToken) {
      accessToken = payload.accessToken;
      refreshToken = payload.refreshToken;

      // Persist the refreshed tokens securely
      await credentialStore.storeTokens(payload.accessToken, payload.refreshToken);

      return {
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
      };
    }
    return null;
  } catch (err) {
    return null;
  }
}

/**
 * Full re-login using the stored email and a fresh login wizard.
 * This is the fallback when both tokens are expired.
 * 
 * @param {string} apiUrl - The backend API URL
 * @returns {Promise<boolean>}
 */
async function reLogin(apiUrl) {
  const { runLoginWizard } = require('./login-wizard');
  consoleLog('[auth] Session expired. Starting re-authentication...');
  const result = await runLoginWizard(apiUrl);
  if (result.success) {
    accessToken = result.accessToken;
    refreshToken = result.refreshToken;
    return true;
  }
  return false;
}

module.exports = {
  initFromCredentialStore,
  attemptTokenRefresh,
  reLogin,
  getAccessToken: () => accessToken,
  setAccessToken: (token) => { accessToken = token; },
  getRefreshToken: () => refreshToken,
  setRefreshToken: (token) => { refreshToken = token; },
};
