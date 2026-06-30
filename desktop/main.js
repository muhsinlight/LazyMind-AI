const { loadConfig } = require('./services/config');
const { consoleLog } = require('./services/logger');
const { startEngine, stopEngine, handleWatcherData } = require('./services/engine');
const { startPowerShellWatcher, stopPowerShellWatcher } = require('./services/watcher');
const { startSyncScheduler, stopSyncScheduler } = require('./services/sync');
const auth = require('./services/auth');

let isQuitting = false;

async function bootstrap() {
  consoleLog('=============================================');
  consoleLog('       LAZYMIND TRACKER DAEMON READY         ');
  consoleLog('=============================================');

  const config = loadConfig();
  if (!config) {
    consoleLog('❌ App terminated due to configuration error.');
    process.exit(1);
    return;
  }

  const authSuccess = await auth.loginAndStart(config);
  if (!authSuccess) {
    consoleLog('⚠️ Starting in Offline Buffer mode. Will attempt login on sync.');
    auth.setAccessToken('offline'); 
  }

  // Start engine, powershell watcher and scheduler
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
  consoleLog('🛑 Shutting down LazyMind Tracker Daemon...');
  
  stopPowerShellWatcher();
  stopEngine();
  stopSyncScheduler();
  
  consoleLog('👋 Tracker terminated.');
  process.exit(0);
}

// Boot the application
bootstrap();
