const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/subscribe', notificationController.subscribe);
router.delete('/unsubscribe', notificationController.unsubscribe);

module.exports = router;
