const Joi = require('joi');

const validate = (schema) => (req, res, next) => {
  const validSchema = {};
  ['params', 'query', 'body'].forEach((key) => {
    if (schema[key]) {
      validSchema[key] = schema[key];
    }
  });

  // If schema is a direct Joi object, treat it as body validation for backward compatibility
  const objectToValidate = Object.keys(validSchema).length > 0 
    ? {} 
    : { body: req.body };
  
  const finalSchema = Object.keys(validSchema).length > 0 
    ? Joi.object(validSchema)
    : Joi.object({ body: schema });

  Object.keys(validSchema).forEach((key) => {
    objectToValidate[key] = req[key];
  });

  const { value, error } = finalSchema.validate(objectToValidate, { abortEarly: false });

  if (error) {
    const details = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/['"]/g, ''),
    }));

    return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details },
    });
  }

  // Update request with validated values
  Object.assign(req, value);
  return next();
};

module.exports = validate;
