const express = require('express');
const router = express.Router();
const habitController = require('../controllers/habitController');
const auth = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createHabitSchema, updateHabitSchema } = require('../validators/habitValidator');

router.use(auth);

router.get('/', habitController.getAll);
router.get('/weekly-report', habitController.getWeeklyReport);
router.post('/', validate(createHabitSchema), habitController.create);
router.put('/:id', validate(updateHabitSchema), habitController.update);
router.delete('/:id', habitController.delete);
router.post('/:id/toggle', habitController.toggle);
router.get('/:id/logs', habitController.getLogs);
router.get('/:id/history', habitController.getHistory);

module.exports = router;
