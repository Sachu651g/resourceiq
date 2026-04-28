import api from './axiosInstance';
import { Volunteer } from '../types';

export async function getVolunteers(filter?: Record<string, string>): Promise<Volunteer[]> {
  const { data } = await api.get('/api/volunteers', { params: filter });
  return data.volunteers;
}

export async function getVolunteer(volunteerId: string): Promise<Volunteer> {
  const { data } = await api.get(`/api/volunteers/${volunteerId}`);
  return data.volunteer;
}

export async function createVolunteer(payload: {
  fullName: string;
  skills: string[];
  availabilitySchedule: Array<{ dayOfWeek: number; startHour: number; endHour: number }>;
  latitude: number;
  longitude: number;
  address?: string;
  languagesSpoken: string[];
  certifications?: string[];
  phoneNumber?: string;
  email: string;
}): Promise<{ volunteerId: string }> {
  const { data } = await api.post('/api/volunteers', payload);
  return data;
}

export async function updateVolunteer(volunteerId: string, patch: Partial<Volunteer>): Promise<void> {
  await api.patch(`/api/volunteers/${volunteerId}`, patch);
}

export async function dispatch(volunteerId: string, needId: string): Promise<{ taskId: string }> {
  const { data } = await api.post(`/api/volunteers/${volunteerId}/dispatch/${needId}`);
  return data;
}

export async function submitRating(taskId: string, rating: number, notes?: string): Promise<void> {
  await api.post(`/api/tasks/${taskId}/rating`, { rating, notes });
}

export async function updateTaskStatus(taskId: string, status: string, beneficiaryCount?: number): Promise<void> {
  await api.post(`/api/tasks/${taskId}/status`, { status, beneficiaryCount });
}
