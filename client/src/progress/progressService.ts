import type { GameResult } from '../models/game';
import type { LocalProgress } from '../models/progress';
import { captureSessionState, assertCurrentSessionState } from '../account/session';
import { synchronizeProgress } from './syncProgress';
import { GUEST_ACCOUNT_ID, localProgressStore } from './progressStore';

export type GameSaveOutcome = {
  progress: LocalProgress;
  syncStatus: 'local' | 'synced' | 'pending';
};

export async function saveSuccessfulGame(result: GameResult): Promise<GameSaveOutcome> {
  const identity = captureSessionState();
  const storedSession = identity.session;
  const accountId = storedSession?.userId ?? GUEST_ACCOUNT_ID;
  const progress = await localProgressStore.recordSuccessfulGame(result, accountId);
  assertCurrentSessionState(identity);
  if (!storedSession) return { progress, syncStatus: 'local' };

  try {
    const synchronized = await synchronizeProgress(storedSession);
    assertCurrentSessionState(identity);
    const pending = await localProgressStore.getPending(accountId);
    assertCurrentSessionState(identity);
    return { progress: synchronized, syncStatus: pending.length ? 'pending' : 'synced' };
  } catch {
    assertCurrentSessionState(identity);
    // The local transaction has succeeded; automatic retries retain the account-scoped queue.
    return { progress, syncStatus: 'pending' };
  }
}
