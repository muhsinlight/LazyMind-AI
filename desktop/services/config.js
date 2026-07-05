/**
 * Configuration Service
 * 
 * Loads application configuration from the .env file.
 * 
 * SECURITY NOTE: User credentials and tokens are stored securely
 * in the OS credential vault via credential-store.js. Only the 
 * API_URL is stored in the local .env configuration file.
 */
const fs = require('fs');
const path = require('path');
const { consoleLog } = require('./logger');

const desktopPath = path.join(__dirname, '..');
const envFilePath = path.join(desktopPath, '.env');

function loadConfig() {
  if (!fs.existsSync(envFilePath)) {
    consoleLog('❌ ERROR: .env file not found in the desktop directory!');
    consoleLog('   Please create a .env file containing:');
    consoleLog('   API_URL=http://localhost:3000/api');
    return null;
  }

  try {
    const envContent = fs.readFileSync(envFilePath, 'utf8');
    const lines = envContent.split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();
      // Skip empty lines or comments
      if (!trimmed || trimmed.startsWith('#')) continue;

      const delimiterIndex = trimmed.indexOf('=');
      if (delimiterIndex === -1) continue;

      const key = trimmed.substring(0, delimiterIndex).trim();
      let value = trimmed.substring(delimiterIndex + 1).trim();

      // Remove single or double quotes around values
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      process.env[key] = value;
    }

    const apiUrl = process.env.API_URL || process.env.APIURL;

    if (!apiUrl) {
      consoleLog('❌ ERROR: .env must contain "API_URL" field.');
      return null;
    }

    return { apiUrl };
  } catch (err) {
    consoleLog(`❌ ERROR: Failed to parse .env: ${err.message}`);
    return null;
  }
}

module.exports = {
  loadConfig,
  desktopPath
};
