const Joi = require('joi');

const validStatuses = ['todo', 'in_progress', 'done', 'missed', 'archived'];

const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(255).required().messages({
    'string.min': 'Title cannot be empty',
    'string.max': 'Title must be at most 255 characters',
    'any.required': 'Title is required',
  }),
  description: Joi.string().trim().max(5000).allow('', null),
  due_date: Joi.date().iso().allow(null),
  due_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .allow('', null)
    .messages({ 'string.pattern.base': 'Time must be in HH:MM or HH:MM:SS format' }),
  priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
  status: Joi.string().valid(...validStatuses).default('todo'),
  project_id: Joi.string().uuid().allow(null),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(255),
  description: Joi.string().trim().max(5000).allow('', null),
  due_date: Joi.date().iso().allow(null),
  due_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .allow('', null),
  priority: Joi.string().valid('low', 'medium', 'high'),
  status: Joi.string().valid(...validStatuses),
  project_id: Joi.string().uuid().allow(null),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

const taskQuerySchema = Joi.object({
  status: Joi.string().valid(...validStatuses),
  priority: Joi.string().valid('low', 'medium', 'high'),
  due_date: Joi.date().iso(),
  project_id: Joi.string().uuid(),
  date_from: Joi.date().iso(),
  date_to: Joi.date().iso(),
  sort_by: Joi.string().valid('due_date', 'priority', 'created_at', 'title').default('priority'),
  sort_order: Joi.string().valid('asc', 'desc').default('desc'),
  after: Joi.string().isoDate(),
  limit: Joi.number().integer().min(1).max(100).default(50),
});

module.exports = { createTaskSchema, updateTaskSchema, taskQuerySchema };
