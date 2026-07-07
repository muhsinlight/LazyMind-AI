const { spawn } = require('child_process');
const readline = require('readline');
const path = require('path');
const { desktopPath } = require('./config');
const { consoleLog } = require('./logger');

let powershellProcess = null;
let isQuitting = false;

function startPowerShellWatcher(onData, onRestartNeeded) {
  isQuitting = false;
  if (powershellProcess) return;

  const psScriptPath = path.join(desktopPath, 'tracker.ps1');
  consoleLog('[tracker] Launching active window watcher subprocess...');

  powershellProcess = spawn('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy', 'Bypass',
    '-File', psScriptPath
  ]);

  const rl = readline.createInterface({
    input: powershellProcess.stdout,
    terminal: false
  });

  rl.on('line', (line) => {
    try {
      const data = JSON.parse(line.trim());
      onData(data);
    } catch (err) {
      // Suppress non-JSON CLI noise
    }
  });

  powershellProcess.stderr.on('data', (data) => {
    consoleLog(`[warn] Watcher stderr: ${data.toString().trim()}`);
  });

  powershellProcess.on('close', (code) => {
    powershellProcess = null;
    if (!isQuitting) {
      consoleLog('[warn] Watcher subprocess closed unexpectedly. Restarting in 5s...');
      setTimeout(onRestartNeeded, 5000);
    }
  });
}

function stopPowerShellWatcher() {
  isQuitting = true;
  if (powershellProcess) {
    powershellProcess.kill();
    powershellProcess = null;
  }
}

module.exports = {
  startPowerShellWatcher,
  stopPowerShellWatcher
};
