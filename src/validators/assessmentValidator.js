const Joi = require('joi');

const createAssessment = Joi.object({
  studentId: Joi.string().required(),
  teacherId: Joi.string().required(),
  classId: Joi.string().required(),
  listeningScore: Joi.number().min(0).max(100).optional(),
  speakingScore: Joi.number().min(0).max(100).optional(),
  readingScore: Joi.number().min(0).max(100).optional(),
  writingScore: Joi.number().min(0).max(100).optional(),
  level: Joi.string().optional(),
  comment: Joi.string().optional(),
  assessmentDate: Joi.date().optional(),
});

const updateAssessment = Joi.object({
  listeningScore: Joi.number().min(0).max(100).optional(),
  speakingScore: Joi.number().min(0).max(100).optional(),
  readingScore: Joi.number().min(0).max(100).optional(),
  writingScore: Joi.number().min(0).max(100).optional(),
  level: Joi.string().optional(),
  comment: Joi.string().allow('').optional(),
});

module.exports = { createAssessment, updateAssessment };
