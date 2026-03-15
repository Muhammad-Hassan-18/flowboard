const userModel = require('../models/userModel');
const ApiResponse = require('../utils/apiResponse');

const userController = {
  async checkUsername(req, res, next) {
    try {
      const { username } = req.params;
      if (!username || username.length < 3) {
        return ApiResponse.error(res, 'Username must be at least 3 characters', 400);
      }
      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return ApiResponse.error(res, 'Username can only contain letters, numbers, and underscores', 400);
      }
      const available = await userModel.checkUsernameAvailable(username);
      return ApiResponse.success(res, { available, username: username.toLowerCase() });
    } catch (error) {
      next(error);
    }
  },

  async searchUsers(req, res, next) {
    try {
      const { q } = req.query;
      if (!q || q.length < 2) {
        return ApiResponse.error(res, 'Search query must be at least 2 characters', 400);
      }
      const users = await userModel.searchUsers(q);
      return ApiResponse.success(res, { users, count: users.length });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = userController;
