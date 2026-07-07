const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { userDataPath, consoleLog } = require('./logger');
const { bufferFilePath, mergeBufferBack } = require('./storage');
const auth = require('./auth');

let syncInterval = null;
let syncInFlight = false;
let syncFailCount = 0;
const SYNC_INTERVAL_MS = 30000;

async function runSync(config) {
  if (syncInFlight) return;
  
  const token = auth.getAccessToken();
  if (!token) {
    consoleLog('[warn] Sync deferred: unauthorized.');
    return;
  }

  const sendingPath = path.join(userDataPath, 'buffer_sending.json');
  
  if (!fs.existsSync(bufferFilePath)) {
    return;
  }

  syncInFlight = true;

  try {
    fs.renameSync(bufferFilePath, sendingPath);
  } catch (err) {
    syncInFlight = false;
    return;
  }

  let activities = [];
  try {
    activities = JSON.parse(fs.readFileSync(sendingPath, 'utf8'));
  } catch (err) {
    if (fs.existsSync(sendingPath)) fs.unlinkSync(sendingPath);
    syncInFlight = false;
    return;
  }

  if (activities.length === 0) {
    if (fs.existsSync(sendingPath)) fs.unlinkSync(sendingPath);
    syncInFlight = false;
    return;
  }

  // Split into chunks of 500
  const chunks = [];
  for (let i = 0; i < activities.length; i += 500) {
    chunks.push(activities.slice(i, i + 500));
  }

  let success = true;
  let tokenToUse = token;

  for (const chunk of chunks) {
    try {
      await axios.post(`${config.apiUrl}/activities/batch`, {
        activities: chunk
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenToUse}`
        },
        timeout: 10000
      });
    } catch (err) {
      if (err.response && err.response.status === 401) {
        consoleLog('[auth] Access token expired. Attempting token refresh...');
        const refreshedTokens = await auth.attemptTokenRefresh(config.apiUrl);
        if (refreshedTokens) {
          tokenToUse = refreshedTokens.accessToken;
          try {
            await axios.post(`${config.apiUrl}/activities/batch`, {
              activities: chunk
            }, {
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenToUse}`
              },
              timeout: 10000
            });
            continue; // Success retry
          } catch (retryErr) {
            success = false;
            break;
          }
        } else {
          consoleLog('[error] Refresh token expired. Attempting full re-login...');
          const reloginSuccess = await auth.reLogin(config.apiUrl);
          if (reloginSuccess) {
            tokenToUse = auth.getAccessToken();
            try {
              await axios.post(`${config.apiUrl}/activities/batch`, {
                activities: chunk
              }, {
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${tokenToUse}`
                },
                timeout: 10000
              });
              continue;
            } catch (reloginRetryErr) {
              success = false;
              break;
            }
          } else {
            success = false;
            break;
          }
        }
      } else {
        consoleLog(`[warn] Sync request failed: ${err.message}`);
        success = false;
        break;
      }
    }
  }

  if (success) {
    try {
      fs.unlinkSync(sendingPath);
      syncFailCount = 0;
      consoleLog(`[sync] Sent ${activities.length} activities successfully.`);
      
      // Restore standard sync interval if we recovered from backoff
      clearInterval(syncInterval);
      syncInterval = setInterval(() => runSync(config), SYNC_INTERVAL_MS);
    } catch (err) {}
  } else {
    consoleLog(`[warn] Sync failed. Activities buffered locally. (${activities.length} total)`);
    mergeBufferBack();
    syncFailCount++;
    const backoffSecs = Math.min(300, 30 * Math.pow(2, syncFailCount - 1));
    
    // Adjust interval dynamically for exponential backoff
    clearInterval(syncInterval);
    syncInterval = setInterval(() => runSync(config), backoffSecs * 1000);
  }

  syncInFlight = false;
}

function startSyncScheduler(config) {
  syncInterval = setInterval(() => runSync(config), SYNC_INTERVAL_MS);
  runSync(config); // Trigger initial
}

function stopSyncScheduler() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}

module.exports = {
  startSyncScheduler,
  stopSyncScheduler
};
