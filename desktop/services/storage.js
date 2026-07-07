const fs = require('fs');
const path = require('path');
const { userDataPath, consoleLog } = require('./logger');

const bufferFilePath = path.join(userDataPath, 'buffer.json');

function writeBufferAtomically(data) {
  const tempPath = bufferFilePath + '.tmp';
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, bufferFilePath);
  } catch (err) {
    consoleLog(`[warn] Buffer write error: ${err.message}`);
  }
}

function appendToBuffer(activity) {
  let list = [];
  if (fs.existsSync(bufferFilePath)) {
    try {
      list = JSON.parse(fs.readFileSync(bufferFilePath, 'utf8'));
      if (!Array.isArray(list)) list = [];
    } catch (err) {
      list = [];
    }
  }
  list.push(activity);
  writeBufferAtomically(list);
}

function mergeBufferBack() {
  const sendingPath = path.join(userDataPath, 'buffer_sending.json');
  try {
    if (fs.existsSync(sendingPath)) {
      let sendingData = [];
      try {
        sendingData = JSON.parse(fs.readFileSync(sendingPath, 'utf8'));
      } catch (e) {}

      let existingData = [];
      if (fs.existsSync(bufferFilePath)) {
        try {
          existingData = JSON.parse(fs.readFileSync(bufferFilePath, 'utf8'));
        } catch (e) {}
      }

      const merged = [...sendingData, ...existingData];
      writeBufferAtomically(merged);
      fs.unlinkSync(sendingPath);
    }
  } catch (err) {}
}

module.exports = {
  bufferFilePath,
  appendToBuffer,
  mergeBufferBack,
  writeBufferAtomically
};
