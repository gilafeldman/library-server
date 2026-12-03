

const Joi = require('joi');

const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source] ?? {}, { abortEarly: false });

  if (error) {
    const validationError = new Error('Validation failed');
    validationError.status = 400;
    validationError.details = error.details.map((detail) => ({
      field: detail.path.join('.'), 
      message: detail.message, 
    }));
    return next(validationError); 
  }


  if (source === 'body') req.body = value;
  next();
};


const objectId = Joi.string().hex().length(24)
  .messages({ 'string.hex': 'must be a valid id', 'string.length': 'must be a valid id' });

const idJoi = Joi.object({ id: objectId.required() });

module.exports = { validate, idJoi, objectId };
