import type { GameResult } from '../models/game';
import { captureSessionState, assertCurrentSessionState } from '../account/session';
import { synchronizeProgress } from './syncProgress';
import { GUEST_ACCOUNT_ID, localProgressStore } from './progressStore';

/**
 * Zapisuje wynik lokalnie dla tożsamości gracza z chwili wywołania.
 * Dla konta uruchamia synchronizację w tle, a oczekujące dane pozostają w kolejce do potwierdzenia przez serwer.
 */
export async function saveSuccessfulGame(result: GameResult): Promise<void> {
  const identity = captureSessionState();
  const storedSession = identity.session;
  const accountId = storedSession?.userId ?? GUEST_ACCOUNT_ID;
  // progressStore zapisuje wynik i dodaje zmiany konta do kolejki odczytywanej przez synchronizeProgress.
  await localProgressStore.recordSuccessfulGame(result, accountId);
  assertCurrentSessionState(identity);
  if (storedSession) void synchronizeProgress(storedSession).catch(() => undefined);
}
