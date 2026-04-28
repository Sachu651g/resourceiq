import api from './axiosInstance';
import { store } from '../store';
import { appendToken, appendMessage, clearStream, setError } from '../store/slices/chatSlice';

export async function getSituationBrief(): Promise<{ brief: string | null; message?: string }> {
  const { data } = await api.get('/api/dashboard/situation-brief');
  return data;
}

export async function createChatSession(): Promise<string> {
  const { data } = await api.post('/api/chat/session');
  return data.sessionId;
}

export async function sendMessage(sessionId: string, message: string): Promise<void> {
  await api.post('/api/chat/message', { sessionId, message });
}

export function subscribeToStream(
  sessionId: string,
  onToken: (token: string) => void,
  onDone: (fullResponse: string) => void,
  onError: (message: string) => void
): () => void {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
  const eventSource = new EventSource(`${baseUrl}/api/chat/stream?sessionId=${sessionId}`);

  eventSource.addEventListener('token', (e: MessageEvent) => {
    const { token } = JSON.parse(e.data);
    onToken(token);
  });

  eventSource.addEventListener('done', (e: MessageEvent) => {
    const { fullResponse } = JSON.parse(e.data);
    onDone(fullResponse);
    eventSource.close();
  });

  eventSource.addEventListener('error', (e: MessageEvent) => {
    try {
      const { message } = JSON.parse((e as any).data || '{}');
      onError(message || 'Streaming error');
    } catch {
      onError('Connection error');
    }
    eventSource.close();
  });

  // Return cleanup function
  return () => eventSource.close();
}
