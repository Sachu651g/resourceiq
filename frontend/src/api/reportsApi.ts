import api from './axiosInstance';

export async function generateMonthlyReport(year: number, month: number): Promise<Blob> {
  const { data } = await api.post(
    '/api/reports/monthly',
    { year, month },
    { responseType: 'blob', timeout: 60000 }
  );
  return data;
}

export function downloadPdf(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function getDashboardKPIs() {
  const { data } = await api.get('/api/dashboard/kpis');
  return data;
}

export async function getActivityFeed() {
  const { data } = await api.get('/api/dashboard/activity');
  return data.feed;
}

export async function getNeedsByCategory() {
  const { data } = await api.get('/api/dashboard/needs-by-category');
  return data.data;
}

export async function getNeedsByUrgency() {
  const { data } = await api.get('/api/dashboard/needs-by-urgency');
  return data.data;
}
