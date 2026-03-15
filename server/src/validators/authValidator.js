const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required()
    .custom((value, helpers) => {
      if (!value.trim()) return helpers.error('string.empty');
      return value;
    })
    .messages({
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name must be at most 100 characters',
      'any.required': 'Name is required',
      'string.empty': 'Name cannot be only whitespace',
    }),
  username: Joi.string().trim().min(3).max(30)
    .pattern(/^[a-zA-Z0-9_-]{3,30}$/)
    .required()
    .messages({
      'string.min': 'Username must be at least 3 characters',
      'string.max': 'Username must be at most 30 characters',
      'string.pattern.base': 'Username can only contain letters, numbers, underscores and hyphens',
      'any.required': 'Username is required',
    }),
  email: Joi.string().trim().email({ minDomainSegments: 2, tlds: { allow: true } }).lowercase().required().messages({
    'string.email': 'Please provide a valid email address (e.g. user@example.com)',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(8).max(128).required().messages({
    'string.min': 'Password must be at least 8 characters',
    'string.max': 'Password must be at most 128 characters',
    'any.required': 'Password is required',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().required().messages({
    'any.required': 'Identifier is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'any.required': 'Refresh token is required',
  }),
});

module.exports = { registerSchema, loginSchema, refreshSchema };
