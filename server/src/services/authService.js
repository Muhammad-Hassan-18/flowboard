const userModel = require('../models/userModel');
const { hashPassword, comparePassword } = require('../utils/hash');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');

class AuthService {
  async register({ name, username, email, password }, guestUserId = null) {
    // Check if email already exists (but not by the guest being converted)
    const existingUser = await userModel.findByEmail(email);
    if (existingUser && existingUser.id !== guestUserId) {
      const error = new Error('An account with this email already exists');
      error.statusCode = 409;
      throw error;
    }

    // Check username availability
    const usernameAvailable = await userModel.checkUsernameAvailable(username);
    if (!usernameAvailable) {
      const error = new Error('This username is already taken');
      error.statusCode = 409;
      throw error;
    }

    const passwordHash = await hashPassword(password);

    let user;
    if (guestUserId) {
      // Convert guest to registered user — keeps all their data
      user = await userModel.convertGuestToUser(guestUserId, { name, username, email, passwordHash });
      if (!user) {
        const error = new Error('Guest session not found or already expired');
        error.statusCode = 404;
        throw error;
      }
      // Clear old tokens from guest session
      await userModel.deleteAllRefreshTokens(guestUserId);
    } else {
      user = await userModel.create({ name, username, email, passwordHash });
    }

    const tokens = await this._generateTokens(user);
    return { user, ...tokens };
  }

  async login({ email: identifier, password }) {
    let user;
    const isEmail = identifier.includes('@');
    if (isEmail) {
      user = await userModel.findByEmail(identifier);
    } else {
      user = await userModel.findByUsername(identifier);
    }

    if (!user) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    if (user.is_guest) {
      const error = new Error('This is a guest account. Please register first.');
      error.statusCode = 401;
      throw error;
    }

    const isValidPassword = await comparePassword(password, user.password_hash);
    if (!isValidPassword) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const tokens = await this._generateTokens(user);
    return {
      user: { id: user.id, name: user.name, username: user.username, email: user.email, is_guest: false, created_at: user.created_at },
      ...tokens,
    };
  }

  async startGuestSession() {
    const guest = await userModel.createGuest();
    const tokens = await this._generateTokens(guest);
    return { user: guest, ...tokens };
  }

  async refresh(refreshToken) {
    const storedToken = await userModel.findRefreshToken(refreshToken);
    if (!storedToken) {
      const error = new Error('Invalid or expired refresh token');
      error.statusCode = 401;
      throw error;
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      await userModel.deleteRefreshToken(refreshToken);
      const error = new Error('Invalid or expired refresh token');
      error.statusCode = 401;
      throw error;
    }

    await userModel.deleteRefreshToken(refreshToken);

    const user = await userModel.findById(decoded.id);
    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    // Check if guest session has expired
    if (user.is_guest && user.guest_expires_at && new Date(user.guest_expires_at) < new Date()) {
      const error = new Error('Guest session has expired. Please register for a permanent account.');
      error.statusCode = 401;
      throw error;
    }

    const tokens = await this._generateTokens(user);
    return { user, ...tokens };
  }

  async logout(refreshToken) {
    if (refreshToken) {
      await userModel.deleteRefreshToken(refreshToken);
    }
  }

  async getProfile(userId) {
    const user = await userModel.findById(userId);
    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }
    return user;
  }

  async cleanupExpiredGuests() {
    const count = await userModel.cleanupExpiredGuests();
    if (count > 0) {
      console.log(`🧹 Cleaned up ${count} expired guest account(s)`);
    }
    return count;
  }

  async _generateTokens(user) {
    const refreshTokenPayload = { id: user.id, email: user.email };
    const refreshToken = generateRefreshToken(refreshTokenPayload);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const sessionRecord = await userModel.saveRefreshToken(user.id, refreshToken, expiresAt);
    const sessionId = sessionRecord.id;

    const accessTokenPayload = { id: user.id, email: user.email, sessionId };
    const accessToken = generateAccessToken(accessTokenPayload);

    return { accessToken, refreshToken };
  }
}

module.exports = new AuthService();
