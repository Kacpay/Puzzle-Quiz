import type { LocalProgress } from '../models/progress';
import { apiClient, type AuthResponse, type Credentials, type ProfileResponse, type RegistrationCredentials } from '../services/api/client';
import { accountSessionStore, captureSessionState, assertCurrentSessionState } from './session';
import { synchronizeProgress } from '../progress/syncProgress';
import { GUEST_ACCOUNT_ID, localProgressStore } from '../progress/progressStore';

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

/** Dla gościa zwraca lokalny postęp i pusty profil bez wywoływania API. */
export async function loadAccountProgress(): Promise<{ profile: ProfileResponse | null; progress: LocalProgress }> {
  const identity = captureSessionState();
  const storedSession = identity.session;
  const local = await localProgressStore.get(storedSession?.userId ?? GUEST_ACCOUNT_ID);
  assertCurrentSessionState(identity);
  if (!storedSession) return { profile: null, progress: local };

  const [profile, progress] = await Promise.all([apiClient.getProfile(storedSession), synchronizeProgress(storedSession)]);
  assertCurrentSessionState(identity);
  return { profile, progress };
}

export async function loadLocalProgress(): Promise<LocalProgress> {
  const identity = captureSessionState();
  const progress = await localProgressStore.get(identity.session?.userId ?? GUEST_ACCOUNT_ID);
  assertCurrentSessionState(identity);
  return progress;
}

/** Odczytuje dane konta niezależnie od rozpoczętej przy otwarciu profilu synchronizacji. Gość nie korzysta z API. */
export async function loadProfile(): Promise<ProfileResponse | null> {
  const identity = captureSessionState();
  if (!identity.session) return null;
  void synchronizeProgress(identity.session).catch(() => undefined);
  const profile = await apiClient.getProfile(identity.session);
  assertCurrentSessionState(identity);
  return profile;
}

export async function signOut(): Promise<void> {
  await accountSessionStore.clear();
}
