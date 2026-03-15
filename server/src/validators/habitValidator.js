const Joi = require('joi');

const validFrequencies = ['daily', 'weekly', 'specific_days'];

const createHabitSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    'string.min': 'Habit name cannot be empty',
    'string.max': 'Habit name must be at most 100 characters',
    'any.required': 'Habit name is required',
  }),
  color: Joi.string()
    .pattern(/^#[0-9a-fA-F]{6}$/)
    .default('#10b981')
    .messages({ 'string.pattern.base': 'Color must be a valid hex code' }),
  frequency: Joi.string().valid(...validFrequencies).default('daily'),
  frequency_days: Joi.string()
    .pattern(/^[1-7](,[1-7])*$/)
    .allow(null)
    .messages({ 'string.pattern.base': 'Frequency days must be comma-separated 1-7 (e.g. 1,3,5)' }),
});

const updateHabitSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100),
  color: Joi.string()
    .pattern(/^#[0-9a-fA-F]{6}$/)
    .messages({ 'string.pattern.base': 'Color must be a valid hex code' }),
  frequency: Joi.string().valid(...validFrequencies),
  frequency_days: Joi.string()
    .pattern(/^[1-7](,[1-7])*$/)
    .allow(null)
    .messages({ 'string.pattern.base': 'Frequency days must be comma-separated 1-7' }),
}).min(1).messages({ 'object.min': 'At least one field must be provided for update' });

const toggleHabitSchema = Joi.object({
  note: Joi.string().trim().max(500).allow('', null),
});

module.exports = { createHabitSchema, updateHabitSchema, toggleHabitSchema };
