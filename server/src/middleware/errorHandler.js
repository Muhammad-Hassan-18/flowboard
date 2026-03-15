const ApiResponse = require('../utils/apiResponse');
const env = require('../config/env');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  if (env.nodeEnv === 'development') {
    console.error(err.stack);
  }

  if (err.code === '23505') {
    return ApiResponse.conflict(res, 'A record with this value already exists');
  }

  if (err.code === '23503') {
    return ApiResponse.badRequest(res, 'Referenced record does not exist');
  }

  if (err.type === 'entity.parse.failed') {
    return ApiResponse.badRequest(res, 'Invalid JSON in request body');
  }

  return ApiResponse.error(
    res,
    env.nodeEnv === 'development' ? err.message : 'Internal server error',
    err.statusCode || 500
  );
};

module.exports = errorHandler;
