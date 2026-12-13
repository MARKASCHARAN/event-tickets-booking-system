import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventSearchParams,
  Role,
} from '@/types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export const apiClient = {
  register(payload: {
    name: string;
    email: string;
    password: string;
    role?: Role;
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  getUpcomingEvents(token: string): Promise<EventItem[]> {
    return request<EventItem[]>('/events', { token });
  },

  searchEvents(token: string, params: EventSearchParams): Promise<EventItem[]> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string' && value.trim().length > 0) {
        query.set(key, value.trim());
      }
    }
    const qs = query.toString();
    return request<EventItem[]>(qs ? `/events/search?${qs}` : '/events', {
      token,
    });
  },

  bookTickets(
    token: string,
    eventId: string,
    tickets: number
  ): Promise<BookingItem> {
    return request<BookingItem>(`/events/${eventId}/book`, {
      method: 'POST',
      token,
      body: { tickets },
    });
  },
};

