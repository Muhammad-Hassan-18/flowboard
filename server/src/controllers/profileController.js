const userModel = require('../models/userModel');
const bcrypt = require('bcryptjs');
const ApiResponse = require('../utils/apiResponse');

const profileController = {
  async getProfile(req, res, next) {
    try {
      const user = await userModel.findById(req.user.id);
      if (!user) return ApiResponse.notFound(res, 'User not found');
      return ApiResponse.success(res, { user });
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const { name, username, theme } = req.body;
      const updates = {};

      if (name !== undefined) {
        if (!name.trim() || name.trim().length < 2) {
          return ApiResponse.badRequest(res, 'Name must be at least 2 characters');
        }
        updates.name = name.trim();
      }

      if (username !== undefined) {
        const cleanUsername = username.trim().toLowerCase();
        if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
          return ApiResponse.badRequest(res, 'Username must be 3-30 characters: letters, numbers, underscores');
        }
        // Check availability (exclude current user)
        const existing = await userModel.findByUsername(cleanUsername);
        if (existing && existing.id !== req.user.id) {
          return ApiResponse.badRequest(res, 'Username is already taken');
        }
        updates.username = cleanUsername;
      }

      if (theme !== undefined) {
        if (!['dark', 'light'].includes(theme)) {
          return ApiResponse.badRequest(res, 'Theme must be "dark" or "light"');
        }
        updates.theme = theme;
      }

      if (Object.keys(updates).length === 0) {
        return ApiResponse.badRequest(res, 'No valid fields to update');
      }

      const user = await userModel.updateProfile(req.user.id, updates);
      return ApiResponse.success(res, { user }, 'Profile updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return ApiResponse.badRequest(res, 'Current password and new password are required');
      }
      if (newPassword.length < 8) {
        return ApiResponse.badRequest(res, 'New password must be at least 8 characters');
      }

      const hash = await userModel.getPasswordHash(req.user.id);
      if (!hash) return ApiResponse.notFound(res, 'User not found');

      const valid = await bcrypt.compare(currentPassword, hash);
      if (!valid) {
        return ApiResponse.badRequest(res, 'Current password is incorrect');
      }

      const newHash = await bcrypt.hash(newPassword, 12);
      await userModel.updatePassword(req.user.id, newHash);

      return ApiResponse.success(res, null, 'Password changed successfully');
    } catch (error) {
      next(error);
    }
  },

  async getSessions(req, res, next) {
    try {
      const sessions = await userModel.getSessions(req.user.id);
      const mapped = sessions.map(s => ({
        ...s,
        isCurrent: String(s.id) === String(req.user.sessionId)
      }));
      return ApiResponse.success(res, { sessions: mapped });
    } catch (error) {
      next(error);
    }
  },

  async revokeSession(req, res, next) {
    try {
      const sessionId = req.params.sessionId;
      const result = await userModel.revokeSession(sessionId, req.user.id);
      if (!result) return ApiResponse.notFound(res, 'Session not found');

      if (String(sessionId) === String(req.user.sessionId)) {
        res.clearCookie('refreshToken');
      }

      return ApiResponse.success(res, null, 'Session revoked');
    } catch (error) {
      next(error);
    }
  },

  async revokeAllSessions(req, res, next) {
    try {
      await userModel.deleteAllRefreshTokens(req.user.id);
      return ApiResponse.success(res, null, 'All sessions revoked');
    } catch (error) {
      next(error);
    }
  },

  async deleteAccount(req, res, next) {
    try {
      const { password } = req.body;

      if (!password) {
        return ApiResponse.badRequest(res, 'Password is required to confirm deletion');
      }

      const hash = await userModel.getPasswordHash(req.user.id);
      if (!hash) return ApiResponse.notFound(res, 'User not found');

      const valid = await bcrypt.compare(password, hash);
      if (!valid) {
        return ApiResponse.badRequest(res, 'Incorrect password');
      }

      await userModel.deleteAccount(req.user.id);
      return ApiResponse.success(res, null, 'Account deleted successfully');
    } catch (error) {
      next(error);
    }
  },
};

module.exports = profileController;
