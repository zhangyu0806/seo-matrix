const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 };

let currentLogLevel = LOG_LEVELS.INFO;

const logger = {
  setLevel(level) {
    currentLogLevel = LOG_LEVELS[level] ?? LOG_LEVELS.INFO;
  },

  debug(...args) {
    if (currentLogLevel <= LOG_LEVELS.DEBUG) console.log('[DEBUG]', ...args);
  },

  info(...args) {
    if (currentLogLevel <= LOG_LEVELS.INFO) console.log('[INFO]', ...args);
  },

  warn(...args) {
    if (currentLogLevel <= LOG_LEVELS.WARN) console.warn('[WARN]', ...args);
  },

  error(...args) {
    if (currentLogLevel <= LOG_LEVELS.ERROR) console.error('[ERROR]', ...args);
  }
};

async function initLogger() {
  try {
    const config = await chrome.storage.sync.get(['logLevel']);
    if (config.logLevel) logger.setLevel(config.logLevel);
  } catch {}
}

initLogger();
