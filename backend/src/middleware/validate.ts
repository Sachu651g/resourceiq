import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

/**
 * Factory middleware that validates req.body against a Joi schema.
 * Returns HTTP 400 with all validation failures if invalid.
 * Does NOT call next() on failure.
 */
export function validate(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Request validation failed',
          details: error.details.map(d => ({
            field: d.path.join('.'),
            message: d.message,
          })),
        },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
      return;
    }

    // Replace req.body with the validated (and stripped) value
    req.body = value;
    next();
  };
}
