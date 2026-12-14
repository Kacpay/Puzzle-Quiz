import * as SecureStore from 'expo-secure-store';

import { apiClient, SessionChangedError, type AuthResponse } from '../services/api/client';

const STORAGE_KEY = 'puzzlequiz.auth-session';

type SessionState = {
  status: 'loading' | 'ready' | 'error';
  session: AuthResponse | null;
  isGuest: boolean;
  error: string | null;
};

const initialState: SessionState = { status: 'loading', session: null, isGuest: false, error: null };
let state = initialState;
let revision = 0;
const listeners = new Set<() => void>();
let sessionWrite = Promise.resolve();

async function persistSession(next: AuthResponse | null) {
  if (next) await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(next));
  else await SecureStore.deleteItemAsync(STORAGE_KEY);
}

function changeSession(next: AuthResponse | null): Promise<void> {
  const expected = state;
  // Kolejkujemy zapisy w SecureStore, by móc przywrócić bieżącą sesję po spóźnionym zapisie.
  const operation = sessionWrite.then(async () => {
    if (state !== expected) throw new SessionChangedError();
    await persistSession(next);
    if (state !== expected) {
      await persistSession(state.session);
      throw new SessionChangedError();
    }
    // Po zapisie sesji aktualizujemy token klienta API i stan odczytywany przez nawigację.
    if (next) apiClient.setSession(next);
    else apiClient.clearSession();
    publish({ status: 'ready', session: next, isGuest: false, error: null });
  });
  sessionWrite = operation.catch(() => undefined);
  return operation;
}

function publish(next: SessionState) {
  revision += 1;
  state = next;
  listeners.forEach(listener => listener());
}

/**
 * Zwraca stan gotowej sesji, którego tożsamość można porównać po operacji asynchronicznej.
 * Przed zakończeniem odtwarzania sesji lub po błędzie odtwarzania zgłasza SessionChangedError.
 */
export function captureSessionState() {
  if (state.status !== 'ready') throw new SessionChangedError();
  return state;
}

export function isCurrentSessionState(captured: SessionState) {
  return state === captured && state.status === 'ready';
}

export function assertCurrentSessionState(captured: SessionState) {
  if (!isCurrentSessionState(captured)) throw new SessionChangedError();
}

export function sessionRouteAccess(snapshot: SessionState) {
  return {
    entry: snapshot.status === 'ready' && snapshot.session === null,
    main: snapshot.status === 'ready' && (snapshot.session !== null || snapshot.isGuest),
  };
}

export const sessionNavigation = {
  getSnapshot: () => state,
  getServerSnapshot: () => initialState,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  async restore(): Promise<void> {
    apiClient.clearSession();
    publish({ ...initialState });
    const startedAt = revision;
    try {
      const session = await accountSessionStore.get();
      // Wynik odczytu z SecureStore obowiązuje tylko wtedy, gdy w trakcie nie zmieniła się sesja.
      if (revision === startedAt) {
        if (session) apiClient.setSession(session);
        publish({ status: 'ready', session, isGuest: false, error: null });
      }
    } catch (error) {
      if (revision === startedAt) publish({
        ...initialState, status: 'error',
        error: error instanceof Error ? error.message : 'Nie udało się odtworzyć sesji.',
      });
    }
  },
  enterGuest() {
    if (state.status === 'ready' && state.session === null) {
      apiClient.clearSession();
      publish({ ...state, isGuest: true });
    }
  },
  leaveGuest() {
    if (state.status === 'ready' && state.isGuest) {
      publish({ ...state, isGuest: false });
    }
  },
};

export const accountSessionStore = {
  async get(): Promise<AuthResponse | null> {
    const stored = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!stored) return null;

    try {
      const session = JSON.parse(stored) as AuthResponse | null;
      if (!session || typeof session.userId !== 'string' || !session.userId ||
          typeof session.accessToken !== 'string' || !session.accessToken) {
        throw new Error('Missing session credentials.');
      }
      // Starsze wpisy zachowują dostęp do konta, choć nie zawierają jeszcze danych do wyświetlenia w profilu.
      if (typeof session.displayName !== 'string' || typeof session.email !== 'string') {
        return { userId: session.userId, accessToken: session.accessToken };
      }
      return session;
    } catch (error) {
      throw new Error('Stored auth session is invalid.', { cause: error });
    }
  },

  async set(session: AuthResponse): Promise<void> {
    await changeSession(session);
  },

  async clear(): Promise<void> {
    await changeSession(null);
  },
};
