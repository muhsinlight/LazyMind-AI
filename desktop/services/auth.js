const axios = require('axios');
const { consoleLog } = require('./logger');

let accessToken = null;
let refreshToken = null;

async function loginAndStart(config) {
  try {
    consoleLog(`🔑 Authenticating to backend at ${config.apiUrl}...`);
    const res = await axios.post(`${config.apiUrl}/auth/login`, {
      email: config.email,
      password: config.password
    });
    
    const payload = res.data && res.data.success ? res.data.data : res.data;
    if (payload && payload.accessToken) {
      accessToken = payload.accessToken;
      refreshToken = payload.refreshToken;
      consoleLog(`✅ Logged in successfully as ${payload.user.name}`);
      return true;
    }
    consoleLog('❌ Login failed: Invalid response payload.');
    return false;
  } catch (err) {
    const errorMsg = err.response && err.response.data && err.response.data.message 
      ? err.response.data.message 
      : err.message;
    consoleLog(`❌ Login failed: ${errorMsg}`);
    return false;
  }
}

async function attemptTokenRefresh(apiUrl) {
  if (!refreshToken) return null;
  try {
    const res = await axios.post(`${apiUrl}/auth/refresh`, { refreshToken });
    const payload = res.data && res.data.success ? res.data.data : res.data;
    if (payload && payload.accessToken) {
      accessToken = payload.accessToken;
      refreshToken = payload.refreshToken;
      return {
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken
      };
    }
    return null;
  } catch (err) {
    return null;
  }
}

module.exports = {
  loginAndStart,
  attemptTokenRefresh,
  getAccessToken: () => accessToken,
  setAccessToken: (token) => { accessToken = token; },
  getRefreshToken: () => refreshToken,
  setRefreshToken: (token) => { refreshToken = token; }
};
