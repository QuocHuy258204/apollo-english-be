const Joi = require('joi');

const createClass = Joi.object({
  courseId: Joi.string().required(),
  teacherId: Joi.string().required(),
  className: Joi.string().min(2).max(200).required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().min(Joi.ref('startDate')).required(),
  maxStudents: Joi.number().min(1).default(20),
  roomId: Joi.string().optional(),
  schedule: Joi.object({
    dayOfWeek: Joi.array().items(Joi.number().min(0).max(6)).optional(),
    startTime: Joi.string().optional(),
    endTime: Joi.string().optional(),
  }).optional(),
  description: Joi.string().optional(),
  status: Joi.string().valid('upcoming', 'ongoing', 'completed', 'cancelled').optional(),
});

const updateClass = Joi.object({
  className: Joi.string().min(2).max(200).optional(),
  courseId: Joi.string().optional(),
  teacherId: Joi.string().optional(),
  maxStudents: Joi.number().min(1).optional(),
  roomId: Joi.string().optional(),
  schedule: Joi.object().optional(),
  status: Joi.string().valid('upcoming', 'ongoing', 'completed', 'cancelled').optional(),
  description: Joi.string().optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
});

const enrollStudent = Joi.object({
  studentId: Joi.string().required(),
});

module.exports = { createClass, updateClass, enrollStudent };
