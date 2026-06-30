const fs = require('fs');
const path = require('path');
const { consoleLog } = require('./logger');

const desktopPath = path.join(__dirname, '..');
const configFilePath = path.join(desktopPath, 'config.json');

function loadConfig() {
  if (!fs.existsSync(configFilePath)) {
    consoleLog('❌ ERROR: config.json file not found! Please create it in the desktop directory.');
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(configFilePath, 'utf8'));
  } catch (err) {
    consoleLog(`❌ ERROR: Failed to parse config.json: ${err.message}`);
    return null;
  }
}

module.exports = {
  loadConfig,
  desktopPath
};
