import type { Travel } from '../components/Dashboard';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error || 'Falha ao processar a requisicao.');
  }

  return payload as T;
}

export const api = {
  listTravels() {
    return request<Travel[]>('/api/travels');
  },
  createTravel(travel: Omit<Travel, 'id'>) {
    return request<Travel>('/api/travels', {
      method: 'POST',
      body: travel,
    });
  },
  updateTravel(id: string, travel: Omit<Travel, 'id'>) {
    return request<Travel>(`/api/travels/${id}`, {
      method: 'PUT',
      body: travel,
    });
  },
  deleteTravel(id: string) {
    return request<void>(`/api/travels/${id}`, {
      method: 'DELETE',
    });
  },
};
