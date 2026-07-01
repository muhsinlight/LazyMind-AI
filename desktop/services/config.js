/**
 * Configuration Service
 * 
 * Loads application configuration from config.json.
 * 
 * SECURITY NOTE: config.json now ONLY stores non-sensitive settings
 * (like apiUrl). User credentials and tokens are stored in the OS
 * credential vault via credential-store.js.
 */
const fs = require('fs');
const path = require('path');
const { consoleLog } = require('./logger');

const desktopPath = path.join(__dirname, '..');
const configFilePath = path.join(desktopPath, 'config.json');

function loadConfig() {
  if (!fs.existsSync(configFilePath)) {
    consoleLog('❌ ERROR: config.json file not found! Please create it in the desktop directory.');
    consoleLog('   Required format: { "apiUrl": "https://your-api-url.com" }');
    return null;
  }
  try {
    const config = JSON.parse(fs.readFileSync(configFilePath, 'utf8'));

    if (!config.apiUrl) {
      consoleLog('❌ ERROR: config.json must contain "apiUrl" field.');
      return null;
    }

    // Warn if legacy plaintext credentials are still present
    if (config.email || config.password) {
      consoleLog('');
      consoleLog('╔══════════════════════════════════════════════════════════╗');
      consoleLog('║  ⚠️  SECURITY WARNING                                    ║');
      consoleLog('║  Plaintext email/password detected in config.json!       ║');
      consoleLog('║  These fields are no longer used and should be REMOVED.  ║');
      consoleLog('║  Credentials are now securely stored in the OS vault.    ║');
      consoleLog('╚══════════════════════════════════════════════════════════╝');
      consoleLog('');
    }

    return { apiUrl: config.apiUrl };
  } catch (err) {
    consoleLog(`❌ ERROR: Failed to parse config.json: ${err.message}`);
    return null;
  }
}

module.exports = {
  loadConfig,
  desktopPath
};
