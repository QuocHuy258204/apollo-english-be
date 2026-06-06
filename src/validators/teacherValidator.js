const Joi = require('joi');

const createTeacher = Joi.object({
  userId: Joi.string().required(),
  fullName: Joi.string().min(2).max(100).required(),
  specialization: Joi.string().optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  qualifications: Joi.array().items(Joi.string()).optional(),
  yearsOfExperience: Joi.number().min(0).optional(),
  maxClassesPerWeek: Joi.number().min(1).optional(),
});

const updateTeacher = Joi.object({
  teacherCode: Joi.string().optional(),
  fullName: Joi.string().min(2).max(100).optional(),
  specialization: Joi.string().optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  qualifications: Joi.array().items(Joi.string()).optional(),
  yearsOfExperience: Joi.number().min(0).optional(),
  maxClassesPerWeek: Joi.number().min(1).optional(),
  status: Joi.string().valid('active', 'inactive', 'on_leave').optional(),
});

module.exports = { createTeacher, updateTeacher };
