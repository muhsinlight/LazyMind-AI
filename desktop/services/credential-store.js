/**
 * Credential Store Service
 * 
 * Securely stores and retrieves authentication tokens using the OS-native
 * credential vault (Windows Credential Manager / macOS Keychain / Linux libsecret).
 * 
 * This replaces the insecure plaintext password storage in config.json.
 */
const keytar = require('keytar');
const { consoleLog } = require('./logger');

const SERVICE_NAME = 'lazymind-desktop-tracker';

const KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER_EMAIL: 'userEmail',
};

/**
 * Store a credential securely in the OS credential vault.
 * @param {string} key - The credential key (e.g. 'accessToken')
 * @param {string} value - The credential value
 */
async function setCredential(key, value) {
  try {
    await keytar.setPassword(SERVICE_NAME, key, value);
  } catch (err) {
    consoleLog(`[warn] Failed to store credential [${key}]: ${err.message}`);
  }
}

/**
 * Retrieve a credential from the OS credential vault.
 * @param {string} key - The credential key
 * @returns {Promise<string|null>} The stored value or null
 */
async function getCredential(key) {
  try {
    return await keytar.getPassword(SERVICE_NAME, key);
  } catch (err) {
    consoleLog(`[warn] Failed to retrieve credential [${key}]: ${err.message}`);
    return null;
  }
}

/**
 * Delete a credential from the OS credential vault.
 * @param {string} key - The credential key
 */
async function deleteCredential(key) {
  try {
    await keytar.deletePassword(SERVICE_NAME, key);
  } catch (err) {
    // Silently ignore - credential may not exist
  }
}

/**
 * Store both access and refresh tokens securely.
 * @param {string} accessToken
 * @param {string} refreshToken
 */
async function storeTokens(accessToken, refreshToken) {
  await setCredential(KEYS.ACCESS_TOKEN, accessToken);
  await setCredential(KEYS.REFRESH_TOKEN, refreshToken);
}

/**
 * Retrieve both stored tokens.
 * @returns {Promise<{accessToken: string|null, refreshToken: string|null}>}
 */
async function getStoredTokens() {
  const accessToken = await getCredential(KEYS.ACCESS_TOKEN);
  const refreshToken = await getCredential(KEYS.REFRESH_TOKEN);
  return { accessToken, refreshToken };
}

/**
 * Store the user's email (non-sensitive, but kept in vault for consistency).
 * @param {string} email
 */
async function storeUserEmail(email) {
  await setCredential(KEYS.USER_EMAIL, email);
}

/**
 * Retrieve the stored user email.
 * @returns {Promise<string|null>}
 */
async function getStoredUserEmail() {
  return await getCredential(KEYS.USER_EMAIL);
}

/**
 * Clear all stored credentials (logout).
 */
async function clearAllCredentials() {
  await deleteCredential(KEYS.ACCESS_TOKEN);
  await deleteCredential(KEYS.REFRESH_TOKEN);
  await deleteCredential(KEYS.USER_EMAIL);
  consoleLog('[auth] All stored credentials cleared from OS vault.');
}

/**
 * Check if valid tokens exist in the credential store.
 * @returns {Promise<boolean>}
 */
async function hasStoredSession() {
  const { accessToken, refreshToken } = await getStoredTokens();
  return !!(accessToken || refreshToken);
}

module.exports = {
  storeTokens,
  getStoredTokens,
  storeUserEmail,
  getStoredUserEmail,
  clearAllCredentials,
  hasStoredSession,
  KEYS,
};
