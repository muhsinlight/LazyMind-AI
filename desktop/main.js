/**
 * LazyMind Desktop Tracker Daemon - Main Entry Point
 * 
 * Boot sequence:
 * 1. Load config (apiUrl only - no passwords on disk)
 * 2. Try restoring session from OS credential vault
 * 3. If no stored session, launch interactive CLI login wizard
 * 4. Start tracking engine, PowerShell watcher, and sync scheduler
 */
const { loadConfig } = require('./services/config');
const { consoleLog } = require('./services/logger');
const { startEngine, stopEngine, handleWatcherData } = require('./services/engine');
const { startPowerShellWatcher, stopPowerShellWatcher } = require('./services/watcher');
const { startSyncScheduler, stopSyncScheduler } = require('./services/sync');
const auth = require('./services/auth');
const credentialStore = require('./services/credential-store');
const { runLoginWizard } = require('./services/login-wizard');

let isQuitting = false;

async function bootstrap() {
  consoleLog('=============================================');
  consoleLog('       LAZYMIND TRACKER DAEMON READY         ');
  consoleLog('=============================================');

  // --- Step 1: Load config (apiUrl only) ---
  const config = loadConfig();
  if (!config) {
    consoleLog('[error] App terminated due to configuration error.');
    process.exit(1);
    return;
  }

  // --- Step 2: Try restoring session from OS credential vault ---
  let authenticated = false;

  const hasSession = await credentialStore.hasStoredSession();
  if (hasSession) {
    consoleLog('[auth] Found stored session in OS credential vault. Validating...');
    authenticated = await auth.initFromCredentialStore(config.apiUrl);
  }

  // --- Step 3: If no valid session, launch login wizard ---
  if (!authenticated) {
    consoleLog('[auth] No valid session found. Starting login wizard...');
    const loginResult = await runLoginWizard(config.apiUrl);
    if (loginResult.success) {
      auth.setAccessToken(loginResult.accessToken);
      auth.setRefreshToken(loginResult.refreshToken);
      authenticated = true;
    }
  }

  if (!authenticated) {
    consoleLog('[warn] Starting in offline buffer mode. Will attempt login on next sync.');
    auth.setAccessToken('offline');
  }

  // --- Step 4: Start engine, watcher, and sync scheduler ---
  startEngine();

  startPowerShellWatcher(
    (data) => handleWatcherData(data),
    () => {
      // Reconnect/restart watcher logic
      startPowerShellWatcher(
        (data) => handleWatcherData(data),
        () => {}
      );
    }
  );

  startSyncScheduler(config);
}

// Graceful Shutdown Management
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

function shutdown() {
  if (isQuitting) return;
  isQuitting = true;
  consoleLog('Shutting down LazyMind Tracker Daemon...');

  stopPowerShellWatcher();
  stopEngine();
  stopSyncScheduler();

  consoleLog('Tracker terminated.');
  process.exit(0);
}

// Boot the application
bootstrap();
