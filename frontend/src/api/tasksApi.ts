import api from './axiosInstance';

export async function updateTaskStatus(
  taskId: string,
  status: string,
  beneficiaryCount?: number
): Promise<void> {
  await api.post(`/api/tasks/${taskId}/status`, { status, beneficiaryCount });
}

export async function submitTaskRating(
  taskId: string,
  rating: number,
  notes?: string
): Promise<void> {
  await api.post(`/api/tasks/${taskId}/rating`, { rating, notes });
}
