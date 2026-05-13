const fs = require('fs');
const path = require('path');
const util = require('util');

const errorHandler = (err, req, res, next) => {
  const errorDump = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n${util.inspect(err, {
    depth: 5,
  })}\n\n`;

  try {
    const logPath = path.join(__dirname, '..', 'error.log');
    fs.appendFileSync(logPath, errorDump);
  } catch (logError) {
    console.error('Unable to write error log', logError);
  }

  console.error(err);

  const detailedMessage =
    err?.message ||
    (typeof err === 'string' ? err : '') ||
    (err ? JSON.stringify(err) : '') ||
    'Something went wrong. Please try again.';
  const isDatabaseConnectionError =
    err?.name === 'MongoServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.cause?.name === 'MongoNetworkError';
  const clientMessage = isDatabaseConnectionError
    ? 'Database connection unavailable. Please check your MongoDB connection and try again.'
    : detailedMessage;
  const statusCode = isDatabaseConnectionError ? 503 : 500;

  if (req.originalUrl.startsWith('/api')) {
    return res.status(statusCode).json({ message: clientMessage });
  }

  return res.status(statusCode).render('pages/error', {
    title: 'Error',
    message: clientMessage,
  });
};

module.exports = errorHandler;
