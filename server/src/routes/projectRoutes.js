const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const auth = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createProjectSchema, updateProjectSchema } = require('../validators/projectValidator');

router.use(auth);

router.get('/', projectController.getAll);
router.get('/:id', projectController.getById);
router.post('/', validate(createProjectSchema), projectController.create);
router.put('/:id', validate(updateProjectSchema), projectController.update);
router.post('/:id/archive', projectController.archive);
router.get('/:id/check-complete', projectController.checkComplete);
router.delete('/:id', projectController.delete);

module.exports = router;
