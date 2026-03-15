const Joi = require('joi');

const validStatuses = ['active', 'completed', 'on_hold', 'archived'];

const createProjectSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    'string.min': 'Project name cannot be empty',
    'string.max': 'Project name must be at most 100 characters',
    'any.required': 'Project name is required',
  }),
  description: Joi.string().trim().max(2000).allow('', null),
  color: Joi.string()
    .pattern(/^#[0-9a-fA-F]{6}$/)
    .default('#6366f1')
    .messages({ 'string.pattern.base': 'Color must be a valid hex code (e.g. #6366f1)' }),
  due_date: Joi.date().iso().allow(null),
  status: Joi.string().valid(...validStatuses).default('active'),
});

const updateProjectSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(2000).allow('', null),
  color: Joi.string()
    .pattern(/^#[0-9a-fA-F]{6}$/)
    .messages({ 'string.pattern.base': 'Color must be a valid hex code' }),
  due_date: Joi.date().iso().allow(null),
  status: Joi.string().valid(...validStatuses),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

module.exports = { createProjectSchema, updateProjectSchema };
