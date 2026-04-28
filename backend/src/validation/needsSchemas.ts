import Joi from 'joi';

const VALID_CATEGORIES = [
  'Food', 'Medical', 'Education', 'Shelter',
  'Mental Health', 'Infrastructure', 'Employment',
];

export const createNeedSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().max(500).optional(),
  category: Joi.string().valid(...VALID_CATEGORIES).required(),
  severityDescription: Joi.string().min(10).max(2000).required(),
  affectedPopulation: Joi.number().integer().min(1).required(),
});

export const updateNeedSchema = Joi.object({
  category: Joi.string().valid(...VALID_CATEGORIES).optional(),
  severityDescription: Joi.string().min(10).max(2000).optional(),
  affectedPopulation: Joi.number().integer().min(1).optional(),
  status: Joi.string().valid('active', 'assigned', 'in_progress', 'completed', 'verified', 'merged').optional(),
}).min(1);
