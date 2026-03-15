const { verifyAccessToken } = require('../utils/jwt');
const ApiResponse = require('../utils/apiResponse');
const userModel = require('../models/userModel');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'Access token is required');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    if (decoded.sessionId) {
      const session = await userModel.findSessionById(decoded.sessionId);
      if (!session) {
        return ApiResponse.unauthorized(res, 'Session revoked');
      }
    }

    req.user = { id: decoded.id, email: decoded.email, sessionId: decoded.sessionId };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Access token has expired');
    }
    return ApiResponse.unauthorized(res, 'Invalid access token');
  }
};

module.exports = auth;
