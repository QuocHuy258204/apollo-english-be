const Joi = require('joi');

const createCourse = {
  body: Joi.object().keys({
    name: Joi.string().required(),
    description: Joi.string().allow('', null),
    level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2').required(),
    duration_weeks: Joi.number().required(),
    total_sessions: Joi.number().required(),
    price: Joi.number().required(),
    status: Joi.string().valid('active', 'inactive', 'draft'),
  }),
};

const updateCourse = {
  params: Joi.object().keys({
    courseId: Joi.string().required(),
  }),
  body: Joi.object().keys({
    name: Joi.string(),
    description: Joi.string().allow('', null),
    level: Joi.string().valid('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'),
    duration_weeks: Joi.number(),
    total_sessions: Joi.number(),
    price: Joi.number(),
    status: Joi.string().valid('active', 'inactive', 'draft'),
  }).min(1),
};

module.exports = {
  createCourse,
  updateCourse,
};
