import { apiClient, type AuthResponse, type Credentials, type RegistrationCredentials } from '../services/api/client';
import { accountSessionStore, captureSessionState, assertCurrentSessionState } from './session';
import { synchronizeProgress } from '../progress/syncProgress';

/**
 * Po logowaniu lub rejestracji zapisuje sesję i podejmuje próbę synchronizacji.
 * Błąd synchronizacji po zapisaniu sesji nie przerywa uwierzytelnienia.
 */
export async function authenticate(
  credentials: Credentials | RegistrationCredentials,
  registering: boolean,
): Promise<AuthResponse> {
  const identity = captureSessionState();
  const session = registering
    ? await apiClient.register(credentials as RegistrationCredentials)
    : await apiClient.login(credentials);
  assertCurrentSessionState(identity);
  await accountSessionStore.set(session);
  try { await synchronizeProgress(session); } catch { /* Kolejka pozostaje dostępna do ponowienia. */ }
  return session;
}

export async function signOut(): Promise<void> {
  await accountSessionStore.clear();
}
