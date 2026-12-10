import { authHeader } from './telegram';
import type {
  ApiCategory,
  ApiMenuItem,
  ApiOrder,
  ApiUser,
  DeliveryType,
  OrderStatus,
} from '../types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = authHeader();
  const headers = new Headers(init?.headers);
  if (auth) {
    headers.set('Authorization', auth);
  }
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;

  if (!res.ok) {
    throw new ApiError(res.status, data.error || `Ошибка сервера (${res.status})`);
  }

  return data;
}

export async function fetchMe(): Promise<{ user: ApiUser }> {
  return apiFetch('/api/me');
}

export async function fetchMenu(all = false): Promise<{
  categories: ApiCategory[];
  items: ApiMenuItem[];
}> {
  return apiFetch(all ? '/api/menu?all=1' : '/api/menu');
}

export async function fetchOrders(params?: {
  scope?: 'all';
  status?: string;
}): Promise<{ orders: ApiOrder[] }> {
  const qs = new URLSearchParams();
  if (params?.scope) qs.set('scope', params.scope);
  if (params?.status) qs.set('status', params.status);
  const query = qs.toString();
  return apiFetch(query ? `/api/orders?${query}` : '/api/orders');
}

export async function fetchOrderById(id: number): Promise<{ order: ApiOrder }> {
  return apiFetch(`/api/orders/${id}`);
}

export async function createOrder(payload: {
  items: Array<{ itemId: number; qty: number; sizeId: string; sauceIds: string[] }>;
  deliveryType: DeliveryType;
  address: string;
  phone: string;
  comment: string;
}): Promise<{ order: ApiOrder }> {
  return apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function patchOrderStatus(
  id: number,
  status: OrderStatus
): Promise<{ order: ApiOrder }> {
  return apiFetch(`/api/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function createCategory(payload: {
  name: string;
  sort?: number;
}): Promise<{ category: ApiCategory }> {
  return apiFetch('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function patchCategory(
  id: number,
  payload: { name?: string; sort?: number; isHidden?: boolean }
): Promise<{ category: ApiCategory }> {
  return apiFetch(`/api/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function createMenuItem(payload: {
  categoryId: number;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
}): Promise<{ item: ApiMenuItem }> {
  return apiFetch('/api/admin/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function patchMenuItem(
  id: number,
  payload: {
    categoryId?: number;
    name?: string;
    description?: string;
    photoUrl?: string;
    price?: number;
    isAvailable?: boolean;
    isHidden?: boolean;
    sort?: number;
  }
): Promise<{ item: ApiMenuItem }> {
  return apiFetch(`/api/admin/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function uploadDishPhoto(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch('/api/admin/upload', {
    method: 'POST',
    body: form,
  });
}
