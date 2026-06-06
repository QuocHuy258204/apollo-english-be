const Joi = require('joi');

const recordAttendance = Joi.object({
  scheduleId: Joi.string().required(),
  studentId: Joi.string().required(),
  classId: Joi.string().required(),
  status: Joi.string().valid('present', 'absent', 'late', 'excused').default('absent'),
  checkInTime: Joi.date().optional(),
  note: Joi.string().allow('').optional(),
});

const bulkRecord = Joi.object({
  scheduleId: Joi.string().required(),
  attendances: Joi.array().items(Joi.object({
    studentId: Joi.string().required(),
    status: Joi.string().valid('present', 'absent', 'late', 'excused').default('absent'),
    checkInTime: Joi.date().optional(),
    note: Joi.string().allow('').optional(),
  })).min(1).required(),
});

const updateAttendance = Joi.object({
  status: Joi.string().valid('present', 'absent', 'late', 'excused').optional(),
  note: Joi.string().allow('').optional(),
});

module.exports = { recordAttendance, bulkRecord, updateAttendance };
