import Joi from 'joi';

const VALID_SKILLS = [
  'Medical', 'Teaching', 'Construction', 'Counseling',
  'Logistics', 'IT', 'Cooking', 'Driving', 'Translation', 'Administration',
];

const availabilitySlotSchema = Joi.object({
  dayOfWeek: Joi.number().integer().min(0).max(6).required(),
  startHour: Joi.number().integer().min(0).max(23).required(),
  endHour: Joi.number().integer().min(0).max(23).greater(Joi.ref('startHour')).required(),
});

export const createVolunteerSchema = Joi.object({
  fullName: Joi.string().min(2).max(200).required(),
  skills: Joi.array().items(Joi.string().valid(...VALID_SKILLS)).min(1).required(),
  availabilitySchedule: Joi.array().items(availabilitySlotSchema).min(1).required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().max(500).optional(),
  languagesSpoken: Joi.array().items(Joi.string().max(100)).min(1).required(),
  certifications: Joi.array().items(Joi.string().max(200)).optional().default([]),
  phoneNumber: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional(),
  email: Joi.string().email().required(),
});

export const updateVolunteerSchema = Joi.object({
  fullName: Joi.string().min(2).max(200).optional(),
  skills: Joi.array().items(Joi.string().valid(...VALID_SKILLS)).min(1).optional(),
  availabilitySchedule: Joi.array().items(availabilitySlotSchema).min(1).optional(),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
  address: Joi.string().max(500).optional(),
  languagesSpoken: Joi.array().items(Joi.string().max(100)).min(1).optional(),
  certifications: Joi.array().items(Joi.string().max(200)).optional(),
  phoneNumber: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional(),
}).min(1);
