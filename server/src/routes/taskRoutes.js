const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const auth = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema, taskQuerySchema } = require('../validators/taskValidator');

// All task routes require auth
router.use(auth);

router.get('/today', taskController.getToday);
router.get('/upcoming', taskController.getUpcoming);
router.get('/', validateQuery(taskQuerySchema), taskController.getAll);
router.get('/:id', taskController.getById);
router.post('/', validate(createTaskSchema), taskController.create);
router.put('/:id', validate(updateTaskSchema), taskController.update);
router.delete('/:id', taskController.delete);

module.exports = router;
