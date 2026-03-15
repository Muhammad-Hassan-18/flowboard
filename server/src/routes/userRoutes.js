const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

// Public — check username availability
router.get('/check-username/:username', userController.checkUsername);

// Protected — search users (for future social features)
router.get('/search', auth, userController.searchUsers);

module.exports = router;
