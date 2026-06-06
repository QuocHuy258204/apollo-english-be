const Joi = require('joi');

const createRoom = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  capacity: Joi.number().min(1).required(),
  location: Joi.string().optional(),
  facilities: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid('available', 'under_maintenance', 'unavailable').optional(),
});

const updateRoom = Joi.object({
  name: Joi.string().min(1).max(100).optional(),
  capacity: Joi.number().min(1).optional(),
  location: Joi.string().optional(),
  facilities: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid('available', 'under_maintenance', 'unavailable').optional(),
});

module.exports = { createRoom, updateRoom };
