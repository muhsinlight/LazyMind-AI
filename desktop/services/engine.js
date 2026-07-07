const axios = require('axios');
const { consoleLog } = require('./logger');
const { appendToBuffer } = require('./storage');
const { loadConfig } = require('./config');
const auth = require('./auth');

let trackingEnabled = false;
let isIdle = false;
let currentSession = null;
let pendingSession = null;
let debounceTimeout = null;
const DEBOUNCE_MS = 500;

function handleWatcherData(data) {
  // Update idle state dynamically based on watcher output
  if (data.isIdle !== undefined) {
    if (data.isIdle && !isIdle) {
      isIdle = true;
      consoleLog('[idle] User idle, freezing tracking.');
      commitSession(null);
    } else if (!data.isIdle && isIdle) {
      isIdle = false;
      consoleLog('[idle] User active, resuming tracking.');
    }
  }

  handleWindowChange(data.appName, data.windowTitle);
}

function handleWindowChange(appName, windowTitle) {
  // Discard own or system background noise processes
  if (!appName ||
    appName.toLowerCase() === 'node' ||
    appName.toLowerCase() === 'lazymind-desktop-tracker' ||
    appName.toLowerCase() === 'idle') {
    return;
  }

  if (!trackingEnabled || isIdle) return;

  const now = new Date();
  pendingSession = { appName, windowTitle, timestamp: now };

  if (debounceTimeout) clearTimeout(debounceTimeout);

  debounceTimeout = setTimeout(() => {
    commitSession(pendingSession);
  }, DEBOUNCE_MS);
}

function commitSession(session) {
  const now = new Date();
  if (currentSession) {
    const duration = Math.round((now - currentSession.startTime) / 1000);
    if (duration >= 1) {
      consoleLog(`[tracker] Logged: ${currentSession.appName} ("${currentSession.windowTitle}") -> ${duration} seconds`);
      appendToBuffer({
        appName: currentSession.appName,
        windowTitle: currentSession.windowTitle,
        startTime: currentSession.startTime.toISOString(),
        endTime: now.toISOString(),
        duration: duration
      });
    }
  }

  if (session) {
    currentSession = {
      appName: session.appName,
      windowTitle: session.windowTitle,
      startTime: session.timestamp
    };
    sendLiveUpdate(session.appName, session.windowTitle);
  } else {
    currentSession = null;
    sendLiveUpdate("Idle", "User is Idle");
  }
}

async function sendLiveUpdate(appName, windowTitle) {
  const config = loadConfig();
  const token = auth.getAccessToken();
  if (!config || !token || token === 'offline') {
    consoleLog(`[warn] Skip live update: unauthorized or offline. Token state: ${token ? 'present' : 'none'}`);
    return;
  }

  consoleLog(`[sync] Sending live status update: ${appName} ("${windowTitle}")...`);
  try {
    await axios.post(`${config.apiUrl}/activities/live`, {
      appName,
      windowTitle
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      timeout: 3000
    });
    consoleLog('[ok] Live status updated successfully.');
  } catch (err) {
    const errorDetail = err.response && err.response.data && err.response.data.message
      ? err.response.data.message
      : err.message;
    consoleLog(`[error] Live status update failed: ${errorDetail}`);
  }
}

function startEngine() {
  trackingEnabled = true;
}

function stopEngine() {
  trackingEnabled = false;
  if (debounceTimeout) {
    clearTimeout(debounceTimeout);
    debounceTimeout = null;
  }
  commitSession(null);
}

module.exports = {
  startEngine,
  stopEngine,
  handleWatcherData
};
