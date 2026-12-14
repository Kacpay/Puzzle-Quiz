import type { LocalProgress } from '../models/progress';
import { apiClient, type AuthResponse } from '../services/api/client';
import { GUEST_ACCOUNT_ID, localProgressStore } from './progressStore';
import { captureSessionState, assertCurrentSessionState } from '../account/session';
import { toBackendGameAttempt } from '../services/api/progressContract';

const inFlight = new WeakMap<object, Promise<LocalProgress>>();

async function sync(session: AuthResponse, identity: ReturnType<typeof captureSessionState>): Promise<LocalProgress> {
  const accountId = session.userId;
  const pending = await localProgressStore.getPending(accountId);
  assertCurrentSessionState(identity);
  if (pending.length) {
    const completions = pending.filter(entry => !entry.attempt);
    const attempts = pending.flatMap(entry => entry.attempt ? [toBackendGameAttempt(entry.attempt)] : []);
    await apiClient.syncProgress({
      completed_boards: completions.map(entry => ({ board_id: entry.boardId })),
      points: completions.flatMap(entry => entry.points === undefined ? [] : [{ board_id: entry.boardId, points: entry.points }]),
      ...(attempts.length ? { game_attempts: attempts } : {}),
    }, session);
  }
  assertCurrentSessionState(identity);
  // Odczyt z API potwierdza ukończenie i wynik także wtedy, gdy odpowiedź wcześniejszego zapisu zaginęła.
  const remote = await apiClient.getProgress(session);
  assertCurrentSessionState(identity);
  await localProgressStore.replace(remote, accountId);
  assertCurrentSessionState(identity);
  const completed = new Set(remote.completedBoards.map(board => board.boardId));
  const scores = new Map(remote.pointsEntries.map(entry => [entry.boardId, entry.points]));
  const attemptIds = new Set(remote.gameAttempts?.map(attempt => attempt.id));
  // Wpis opuszcza kolejkę po potwierdzeniu ukończenia i co najmniej takiego wyniku, jaki wysłano.
  let confirmed = true;
  for (const entry of pending) {
    assertCurrentSessionState(identity);
    if (entry.attempt) {
      // replace usuwa znacznik oczekiwania tylko dla rozgrywek zwróconych przez serwer.
      if (!attemptIds.has(entry.attempt.id)) confirmed = false;
      continue;
    }
    const score = scores.get(entry.boardId);
    if (completed.has(entry.boardId) && (entry.points === undefined || (score !== undefined && score >= entry.points))) {
      await localProgressStore.acknowledge(entry.boardId, score, accountId);
    } else { confirmed = false; }
  }
  if (!confirmed) throw new Error('Server did not confirm the uploaded progress.');
  const progress = await localProgressStore.get(accountId);
  assertCurrentSessionState(identity);
  return progress;
}

/**
 * Synchronizuje lokalną kolejkę z postępem na serwerze dla aktywnej sesji konta.
 * Równoległe wywołania dla tej samej sesji współdzielą wynik trwającej operacji.
 */
export function synchronizeProgress(session: AuthResponse): Promise<LocalProgress> {
  if (session.userId === GUEST_ACCOUNT_ID || !session.accessToken) {
    return Promise.reject(new Error('A valid account session is required for synchronization.'));
  }
  let identity: ReturnType<typeof captureSessionState>;
  try {
    identity = captureSessionState();
    if (identity.session?.userId !== session.userId || identity.session.accessToken !== session.accessToken) {
      throw new Error('Synchronization requires the current account session.');
    }
  } catch (error) { return Promise.reject(error); }
  const existing = inFlight.get(identity);
  if (existing) return existing;
  const operation = sync(session, identity).finally(() => { inFlight.delete(identity); });
  inFlight.set(identity, operation);
  return operation;
}
