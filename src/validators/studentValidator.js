const Joi = require('joi');

const createStudent = Joi.object({
  userId: Joi.string().required(),
  fullName: Joi.string().min(2).max(100).required(),
  dateOfBirth: Joi.date().optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').optional(),
});

const updateStudent = Joi.object({
  studentCode: Joi.string().optional(),
  fullName: Joi.string().min(2).max(100).optional(),
  dateOfBirth: Joi.date().optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').optional(),
  status: Joi.string().valid('active', 'paused', 'graduated', 'dropped').optional(),
});

module.exports = { createStudent, updateStudent };
