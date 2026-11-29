import type { GameResult } from '../models/game';
import type { LocalProgress } from '../models/progress';
import { captureSessionState, assertCurrentSessionState } from '../account/session';
import { synchronizeProgress } from './syncProgress';
import { GUEST_ACCOUNT_ID, localProgressStore } from './progressStore';

export type GameSaveOutcome = {
  progress: LocalProgress;
  syncStatus: 'local' | 'synced' | 'pending';
};

/**
 * Zapisuje wynik lokalnie dla tożsamości gracza z chwili wywołania. Gość otrzymuje status `local`.
 * Status `pending` potwierdza zapis lokalny. Synchronizacja może jeszcze trwać lub wymagać ponowienia.
 * Przy `waitForSync: false` funkcja zwraca wynik bez czekania na odpowiedź serwera.
 */
export async function saveSuccessfulGame(
  result: GameResult,
  { waitForSync = true }: { waitForSync?: boolean } = {},
): Promise<GameSaveOutcome> {
  const identity = captureSessionState();
  const storedSession = identity.session;
  const accountId = storedSession?.userId ?? GUEST_ACCOUNT_ID;
  // progressStore zapisuje wynik i dodaje zmiany konta do kolejki odczytywanej przez synchronizeProgress.
  const progress = await localProgressStore.recordSuccessfulGame(result, accountId);
  assertCurrentSessionState(identity);
  if (!storedSession) return { progress, syncStatus: 'local' };

  try {
    const synchronization = synchronizeProgress(storedSession);
    if (!waitForSync) {
      void synchronization.catch(() => undefined);
      return { progress, syncStatus: 'pending' };
    }

    const synchronized = await synchronization;
    assertCurrentSessionState(identity);
    const pending = await localProgressStore.getPending(accountId);
    assertCurrentSessionState(identity);
    return { progress: synchronized, syncStatus: pending.length ? 'pending' : 'synced' };
  } catch {
    assertCurrentSessionState(identity);
    return { progress, syncStatus: 'pending' };
  }
}
