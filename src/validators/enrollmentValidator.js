const Joi = require('joi');

const createEnrollment = Joi.object({
  studentId: Joi.string().required(),
  courseId: Joi.string().required(),
  classId: Joi.string().optional(),
  preferredTime: Joi.object({
    dayOfWeek: Joi.array().items(Joi.number().min(0).max(6)).optional(),
    startTime: Joi.string().optional(),
    endTime: Joi.string().optional(),
  }).optional(),
});

const approveEnrollment = Joi.object({
  classId: Joi.string().optional(),
});

const rejectEnrollment = Joi.object({
  reason: Joi.string().min(2).required(),
});

module.exports = { createEnrollment, approveEnrollment, rejectEnrollment };
