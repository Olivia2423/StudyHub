const formatMessage = (level, messages) => {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level}] ${messages.map(String).join(' ')}`;
};

const isTest = process.env.NODE_ENV === 'test';

const logger = {
  info: (...messages) => {
    if (!isTest) {
      // eslint-disable-next-line no-console
      console.log(formatMessage('INFO', messages));
    }
  },
  warn: (...messages) => {
    if (!isTest) {
      // eslint-disable-next-line no-console
      console.warn(formatMessage('WARN', messages));
    }
  },
  error: (...messages) => {
    if (!isTest) {
      // eslint-disable-next-line no-console
      console.error(formatMessage('ERROR', messages));
    }
  },
  debug: (...messages) => {
    if (process.env.NODE_ENV !== 'production' && !isTest) {
      // eslint-disable-next-line no-console
      console.debug(formatMessage('DEBUG', messages));
    }
  }
};

module.exports = logger;


