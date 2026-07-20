const { validationResult } = require('express-validator');
const { error } = require('../utils/apiResponse');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return error(res, 'Validation failed', result.array().map((item) => item.msg), 422);
}

function notFound(req, res) {
  return error(res, 'Route not found', [], 404);
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || 500;
  return error(res, err.message || 'Internal server error', err.errors || [], status);
}

module.exports = { validate, notFound, errorHandler };
