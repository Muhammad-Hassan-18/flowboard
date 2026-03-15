const authService = require('../services/authService');
const ApiResponse = require('../utils/apiResponse');

const authController = {
  async register(req, res, next) {
    try {
      // If already authenticated as guest, migrate data to new account
      const guestUserId = req.user?.id || null;
      const { user, accessToken, refreshToken } = await authService.register(req.body, guestUserId);
      return ApiResponse.created(res, { user, accessToken, refreshToken }, 'Registration successful');
    } catch (error) {
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const { user, accessToken, refreshToken } = await authService.login(req.body);
      return ApiResponse.success(res, { user, accessToken, refreshToken }, 'Login successful');
    } catch (error) {
      next(error);
    }
  },

  async guest(req, res, next) {
    try {
      const { user, accessToken, refreshToken } = await authService.startGuestSession();
      return ApiResponse.created(res, { user, accessToken, refreshToken }, 'Guest session started');
    } catch (error) {
      next(error);
    }
  },

  async refresh(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refresh(refreshToken);
      return ApiResponse.success(res, result, 'Token refreshed');
    } catch (error) {
      next(error);
    }
  },

  async logout(req, res, next) {
    try {
      const { refreshToken } = req.body;
      await authService.logout(refreshToken);
      return ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  },

  async me(req, res, next) {
    try {
      const user = await authService.getProfile(req.user.id);
      return ApiResponse.success(res, { user });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
