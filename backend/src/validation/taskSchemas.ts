import Joi from 'joi';

export const updateTaskStatusSchema = Joi.object({
  status: Joi.string()
    .valid('In Progress', 'Completed', 'Verified', 'Declined')
    .required(),
  beneficiaryCount: Joi.when('status', {
    is: 'Completed',
    then: Joi.number().integer().min(0).required(),
    otherwise: Joi.number().integer().min(0).optional(),
  }),
});

export const submitRatingSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  notes: Joi.string().max(1000).optional(),
});

export const chatMessageSchema = Joi.object({
  sessionId: Joi.string().uuid().required(),
  message: Joi.string().min(1).max(4000).required(),
});

export const monthlyReportSchema = Joi.object({
  year: Joi.number().integer().min(2020).max(2100).required(),
  month: Joi.number().integer().min(1).max(12).required(),
});
