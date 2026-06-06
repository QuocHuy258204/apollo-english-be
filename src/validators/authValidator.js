const Joi = require('joi');

const register = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().valid('admin', 'teacher', 'staff', 'student').default('student'),
  specialization: Joi.string().optional(),
  dateOfBirth: Joi.date().allow(null, '').optional(),
  phone: Joi.string().optional(),
  level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').optional(),
});

const login = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const changePassword = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
});

const updateProfile = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().allow('').optional(),
  specialization: Joi.string().allow('').optional(),
  dateOfBirth: Joi.date().allow(null, '').optional(),
  level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').optional(),
  parentPhone: Joi.string().allow('').optional(),
  parentEmail: Joi.string().email().allow('').optional(),
}).min(1);

const forgotPassword = Joi.object({
  email: Joi.string().email().required(),
});

const resetPassword = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
});

const refreshToken = Joi.object({
  refreshToken: Joi.string().required(),
});

module.exports = {
  register,
  login,
  changePassword,
  updateProfile,
  forgotPassword,
  resetPassword,
  refreshToken,
};
