const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');
const { registerSchema, loginSchema, refreshSchema } = require('../validators/authValidator');
const { authLimiter } = require('../middleware/rateLimiter');

// Optional auth middleware — attaches user if token present, but doesn't block
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  // Run regular auth, but swallow errors (guest may have expired)
  auth(req, res, (err) => {
    if (err) return next(); // proceed without user
    next();
  });
};

router.post('/register', authLimiter, optionalAuth, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/guest', authLimiter, authController.guest);
router.post('/refresh', validate(refreshSchema), authController.refresh);
router.post('/logout', auth, authController.logout);
router.get('/me', auth, authController.me);

module.exports = router;
