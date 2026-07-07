/**
 * Login Wizard Service
 * 
 * Interactive CLI login flow for first-time setup.
 * The user enters their email and password ONCE via stdin.
 * After successful authentication, tokens are stored in the OS credential vault
 * and plaintext passwords are NEVER persisted to disk.
 */
const readline = require('readline');
const axios = require('axios');
const { consoleLog } = require('./logger');
const credentialStore = require('./credential-store');

/**
 * Create a readline interface for interactive CLI input.
 * @returns {readline.Interface}
 */
function createReadlineInterface() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

/**
 * Prompt the user for input via CLI.
 * @param {readline.Interface} rl - The readline interface
 * @param {string} question - The prompt question
 * @returns {Promise<string>} The user's input
 */
function prompt(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

/**
 * Run the interactive login wizard.
 * Prompts for email and password, authenticates against the backend,
 * and stores tokens securely in the OS credential vault.
 * 
 * @param {string} apiUrl - The backend API URL
 * @returns {Promise<{success: boolean, accessToken?: string, refreshToken?: string}>}
 */
async function runLoginWizard(apiUrl) {
  consoleLog('');
  consoleLog('╔═══════════════════════════════════════════════╗');
  consoleLog('║         LazyMind - First Time Setup           ║');
  consoleLog('║                                               ║');
  consoleLog('║  Your credentials will be stored securely in  ║');
  consoleLog('║  the OS credential vault (never on disk).     ║');
  consoleLog('╚═══════════════════════════════════════════════╝');
  consoleLog('');

  const rl = createReadlineInterface();

  try {
    const email = await prompt(rl, 'Email: ');
    if (!email) {
      consoleLog('[error] Email cannot be empty.');
      rl.close();
      return { success: false };
    }

    const password = await prompt(rl, 'Password: ');
    if (!password) {
      consoleLog('[error] Password cannot be empty.');
      rl.close();
      return { success: false };
    }

    rl.close();

    consoleLog(`\n[auth] Authenticating ${email} against ${apiUrl}...`);

    const res = await axios.post(`${apiUrl}/auth/login`, { email, password });
    const payload = res.data && res.data.success ? res.data.data : res.data;

    if (payload && payload.accessToken) {
      // Store tokens securely in OS credential vault
      await credentialStore.storeTokens(payload.accessToken, payload.refreshToken);
      await credentialStore.storeUserEmail(email);

      consoleLog(`[ok] Logged in successfully as ${payload.user.name}`);
      consoleLog('[auth] Tokens stored securely in OS credential vault.');
      consoleLog('   (You will NOT need to enter your password again.)\n');

      return {
        success: true,
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
      };
    }

    consoleLog('[error] Login failed: Invalid response from server.');
    return { success: false };
  } catch (err) {
    const rlRef = rl;
    try { rlRef.close(); } catch (_) {}

    const errorMsg = err.response && err.response.data && err.response.data.message
      ? err.response.data.message
      : err.message;
    consoleLog(`[error] Login failed: ${errorMsg}`);
    return { success: false };
  }
}

module.exports = {
  runLoginWizard,
};
