const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', profileController.getProfile);
router.put('/', profileController.updateProfile);
router.put('/password', profileController.changePassword);
router.get('/sessions', profileController.getSessions);
router.delete('/sessions/:sessionId', profileController.revokeSession);
router.delete('/sessions', profileController.revokeAllSessions);
router.delete('/account', profileController.deleteAccount);

module.exports = router;
