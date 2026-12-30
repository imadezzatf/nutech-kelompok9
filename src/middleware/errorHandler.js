'use strict';

class AppError extends Error {
  constructor(statusCode, message, code = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function errorHandler(logger, nodeEnv) {
  return (err, req, res, _next) => {
    const isKnown = err instanceof AppError || (Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 500);
    const statusCode = isKnown ? err.statusCode : 500;
    const message = isKnown ? err.message : 'Internal server error';
    const code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');

    if (logger) {
      const logMethod = statusCode >= 500 ? 'error' : 'warn';
      logger[logMethod]('Request error', {
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl,
        statusCode,
        code,
        error: err.message,
      });
    }

    const payload = { error: message, code };
    if (nodeEnv !== 'production' && statusCode >= 500) {
      payload.detail = err.message;
    }
    res.status(statusCode).json(payload);
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.path}`,
    code: 'NOT_FOUND',
  });
}

module.exports = { AppError, errorHandler, notFoundHandler };
