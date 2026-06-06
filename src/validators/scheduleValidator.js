const Joi = require('joi');

const createSchedule = Joi.object({
  classId: Joi.string().required(),
  teacherId: Joi.string().required(),
  roomId: Joi.string().required(),
  sessionNumber: Joi.number().min(1).required(),
  date: Joi.date().required(),
  startTime: Joi.string().required(),
  endTime: Joi.string().required(),
  topic: Joi.string().optional().allow(''),
  duration: Joi.number().optional(),
  notes: Joi.string().optional().allow(''),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled').optional(),
});

const updateSchedule = Joi.object({
  roomId: Joi.string().optional(),
  date: Joi.date().optional(),
  startTime: Joi.string().optional(),
  endTime: Joi.string().optional(),
  topic: Joi.string().optional().allow(''),
  notes: Joi.string().optional().allow(''),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled').optional(),
});

const bulkCreateSchedule = Joi.object({
  classId: Joi.string().required(),
  teacherId: Joi.string().required(),
  roomId: Joi.string().required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().required(),
  daysOfWeek: Joi.array().items(Joi.number().min(0).max(6)).min(1).required(),
  startTime: Joi.string().required(),
  endTime: Joi.string().required(),
});

const cancelSchedule = Joi.object({
  reason: Joi.string().optional().allow(''),
});

module.exports = { createSchedule, updateSchedule, bulkCreateSchedule, cancelSchedule };
