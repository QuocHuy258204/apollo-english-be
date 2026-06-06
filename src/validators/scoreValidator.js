const Joi = require('joi');

const createScore = Joi.object({
  classId: Joi.string().required(),
  studentId: Joi.string().required(),
  teacherId: Joi.string().required(),
  score: Joi.number().min(0).required(),
  scoreType: Joi.string().valid('midterm', 'final', 'homework', 'participation').required(),
  maxScore: Joi.number().min(1).default(100),
  comment: Joi.string().optional(),
  recordedDate: Joi.date().optional(),
});

const updateScore = Joi.object({
  score: Joi.number().min(0).optional(),
  comment: Joi.string().allow('').optional(),
});

module.exports = { createScore, updateScore };
