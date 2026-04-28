import api from './axiosInstance';
import { Need, BulkUploadResponse, MatchResponse } from '../types';

// The backend stores location as { latitude, longitude } nested under `location`.
// We flatten it here so the rest of the frontend can use need.latitude / need.longitude directly.
function flattenNeed(raw: any): Need {
  return {
    ...raw,
    latitude: raw.location?.latitude ?? raw.latitude,
    longitude: raw.location?.longitude ?? raw.longitude,
  };
}

export async function getNeeds(filter?: Record<string, string>): Promise<Need[]> {
  const { data } = await api.get('/api/needs', { params: filter });
  return (data.needs as any[]).map(flattenNeed);
}

export async function getNeed(needId: string): Promise<Need> {
  const { data } = await api.get(`/api/needs/${needId}`);
  return flattenNeed(data.need);
}

export async function createNeed(payload: {
  latitude: number;
  longitude: number;
  address?: string;
  category: string;
  severityDescription: string;
  affectedPopulation: number;
}): Promise<{ needId: string; status: string }> {
  const { data } = await api.post('/api/needs', payload);
  return data;
}

export async function updateNeed(needId: string, patch: Partial<Need>): Promise<void> {
  await api.patch(`/api/needs/${needId}`, patch);
}

export async function uploadBulk(file: File): Promise<BulkUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/api/needs/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000, // 2 min for large uploads
  });
  return data;
}

export async function getMatches(needId: string): Promise<MatchResponse> {
  const { data } = await api.get(`/api/needs/${needId}/matches`);
  return data;
}

export async function getUrgencyTimeline(needId: string, days = 30) {
  const { data } = await api.get(`/api/needs/${needId}/urgency-timeline`, { params: { days } });
  return data.timeline;
}
