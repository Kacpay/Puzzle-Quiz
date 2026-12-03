import { Platform } from 'react-native';

import type { LocalProgress } from '../../models/progress';
import { fromBackendProgress, type BackendProgressResponse, type BackendProgressSyncPayload } from './progressContract';

const API_BASE_URL = `${Platform.OS === 'android' ? 'http://10.0.2.2' : 'http://127.0.0.1'}:8000/api/v1`;

export type Credentials = {
  email: string;
  password: string;
};

export type RegistrationCredentials = Credentials & {
  displayName: string;
};

export type AuthResponse = {
  accessToken: string;
  userId: string;
};

export type ProfileResponse = {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
  completed_boards_count: number;
  total_points: number;
};

export type ProgressSyncPayload = BackendProgressSyncPayload;

export interface ApiClient {
  register(credentials: RegistrationCredentials): Promise<AuthResponse>;
  login(credentials: Credentials): Promise<AuthResponse>;
  getProfile(requestSession?: AuthResponse): Promise<ProfileResponse>;
  getProgress(requestSession?: AuthResponse): Promise<LocalProgress>;
  syncProgress(payload: ProgressSyncPayload, requestSession?: AuthResponse): Promise<void>;
  setSession(session: AuthResponse): void;
  clearSession(): void;
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let session: AuthResponse | null = null;
let sessionGeneration = 0;
const requests = new Set<AbortController>();

export class SessionChangedError extends Error {
  constructor() { super('Session changed or is unavailable.'); }
}

function assertSession(requestSession: AuthResponse | null, generation: number, authenticated: boolean) {
  if (generation !== sessionGeneration || (authenticated && (!session || !requestSession ||
      session.userId !== requestSession.userId || session.accessToken !== requestSession.accessToken))) {
    throw new SessionChangedError();
  }
}

const request = async <T>(path: string, init: RequestInit = {}, requestSession = session,
  generation = sessionGeneration, authenticated = true): Promise<T> => {
  assertSession(requestSession, generation, authenticated);
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (requestSession?.accessToken) headers.set('Authorization', `Bearer ${requestSession.accessToken}`);

  const controller = new AbortController();
  requests.add(controller);
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
    } catch (error) {
      assertSession(requestSession, generation, authenticated);
      throw new Error('Nie można połączyć się z serwerem. Sprawdź, czy backend działa.', { cause: error });
    }
    assertSession(requestSession, generation, authenticated);
    if (!response.ok) {
      let message = `Żądanie nie powiodło się (${response.status}).`;
      try {
        const body = (await response.json()) as { detail?: string };
        if (body.detail) message = body.detail;
      } catch {
        // Gdy nie można odczytać treści błędu, zostaje komunikat z kodem HTTP.
      }
      assertSession(requestSession, generation, authenticated);
      throw new ApiError(message, response.status);
    }
    const body = (await response.json()) as T;
    assertSession(requestSession, generation, authenticated);
    return body;
  } finally {
    clearTimeout(timeout);
    requests.delete(controller);
  }
};

export const apiClient: ApiClient = {
  async register(credentials) {
    const response = await request<{ access_token: string; user_id: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password,
        display_name: credentials.displayName,
      }),
    }, null, sessionGeneration, false);
    return { accessToken: response.access_token, userId: response.user_id };
  },
  async login(credentials) {
    const response = await request<{ access_token: string; user_id: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }, null, sessionGeneration, false);
    return { accessToken: response.access_token, userId: response.user_id };
  },
  async getProfile(requestSession) {
    return request<ProfileResponse>('/profile', {}, requestSession);
  },
  async getProgress(requestSession) {
    return fromBackendProgress(await request<BackendProgressResponse>('/progress', {}, requestSession));
  },
  async syncProgress(payload, requestSession) {
    const generation = sessionGeneration;
    const capturedSession = requestSession ?? session;
    assertSession(capturedSession, generation, true);
    // Backend przyjmuje punkty dopiero po zapisaniu ukończenia planszy.
    for (const item of payload.completed_boards) {
      await request('/progress/completed-boards', {
        method: 'POST',
        body: JSON.stringify(item),
      }, capturedSession, generation);
    }
    for (const item of payload.points) {
      await request('/progress/points', {
        method: 'POST',
        body: JSON.stringify(item),
      }, capturedSession, generation);
    }
    for (const item of payload.game_attempts ?? []) {
      await request('/progress/game-attempts', {
        method: 'POST',
        body: JSON.stringify(item),
      }, capturedSession, generation);
    }
  },
  setSession(nextSession) {
    if (session?.userId === nextSession.userId && session.accessToken === nextSession.accessToken) return;
    sessionGeneration += 1;
    requests.forEach(controller => controller.abort());
    session = nextSession;
  },
  clearSession() {
    sessionGeneration += 1;
    requests.forEach(controller => controller.abort());
    session = null;
  },
};

export { ApiError };
