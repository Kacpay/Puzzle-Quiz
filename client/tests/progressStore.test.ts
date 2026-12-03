import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameResult } from '../src/models/game';

// Zapytania i wycofanie transakcji wykonuje SQLite. Test zastępuje jedynie natywny most Expo.
const bridge = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('expo-sqlite', () => ({ openDatabaseAsync: bridge.open }));
const sessionBridge = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), clear: vi.fn(), sync: vi.fn(), api: { clearSession: vi.fn(), setSession: vi.fn(), getProgress: vi.fn(), syncProgress: vi.fn() } }));
vi.mock('expo-secure-store', () => ({ getItemAsync: sessionBridge.get, setItemAsync: sessionBridge.set, deleteItemAsync: sessionBridge.clear }));
vi.mock('../src/progress/syncProgress', () => ({ synchronizeProgress: sessionBridge.sync }));
vi.mock('../src/services/api/client', () => ({ apiClient: sessionBridge.api, SessionChangedError: class extends Error {} }));
let sql: DatabaseSync;
let adapter: ReturnType<typeof createAdapter>;
function createAdapter(database: DatabaseSync) {
  let tail = Promise.resolve();
  const connection = {
    execAsync: vi.fn(async (query: string) => { database.exec(query); }),
    getFirstAsync: async (query: string, ...params: Array<string | number>) => database.prepare(query).get(...params),
    getAllAsync: async (query: string, ...params: Array<string | number>) => database.prepare(query).all(...params),
    runAsync: vi.fn(async (query: string, ...params: Array<string | number>) => database.prepare(query).run(...params)),
    closeAsync: vi.fn(async () => { database.close(); }),
    withExclusiveTransactionAsync: async (task: (transaction: object) => Promise<void>) => {
      const operation = tail.then(async () => {
        database.exec('BEGIN');
        try { await task(connection); database.exec('COMMIT'); }
        catch (error) { database.exec('ROLLBACK'); throw error; }
      });
      tail = operation.catch(() => undefined);
      await operation;
    },
  };
  return connection;
}
const result: GameResult = {
  boardId: 'board-1', score: 100, isSuccess: true, revealedPieces: 1,
  totalPieces: 1, errors: 0, penalty: 0, completionBonus: 0,
};
beforeEach(() => {
  vi.resetModules();
  sql = new DatabaseSync(':memory:');
  adapter = createAdapter(sql);
  bridge.open.mockReset().mockResolvedValue(adapter);
  sessionBridge.api.getProgress.mockReset();
  sessionBridge.api.syncProgress.mockReset();
});
afterEach(() => { if (!adapter.closeAsync.mock.calls.length) sql.close(); });

describe('SQLite progress storage', () => {
  it.each(['network unavailable', 'session expired'])('keeps actual SQLite progress and pending item after %s', async message => {
    sessionBridge.get.mockResolvedValue(JSON.stringify({ userId: 'A', accessToken: 'token' }));
    sessionBridge.sync.mockRejectedValue(new Error(message));
    await (await import('../src/account/session')).sessionNavigation.restore();
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'pending' });
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    expect((await store.get('A')).completedBoards).toHaveLength(1);
    expect(sql.prepare('SELECT * FROM pending_completions').all()).toEqual([{ account_id: 'A', board_id: 'board-1' }]);
    expect((await store.get('guest')).completedBoards).toHaveLength(0);
  });
  it('isolates two accounts and guest and persists across module reloads', async () => {
    let { localProgressStore: store } = await import('../src/progress/progressStore');
    await store.recordSuccessfulGame(result, 'A');
    await store.recordSuccessfulGame({ ...result, score: 200 }, 'B');
    await store.recordSuccessfulGame({ ...result, score: 300 }, 'guest');
    vi.resetModules();
    store = (await import('../src/progress/progressStore')).localProgressStore;
    expect((await store.get('A')).pointsEntries[0].points).toBe(100);
    expect((await store.get('B')).pointsEntries[0].points).toBe(200);
    expect((await store.get('guest')).pointsEntries[0].points).toBe(300);
    expect(sql.prepare('SELECT account_id FROM pending_completions ORDER BY account_id').all())
      .toEqual([{ account_id: 'A' }, { account_id: 'B' }]);
  });
  it('rolls back completion and points if recording the pending item fails', async () => {
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    const run = adapter.runAsync.getMockImplementation()!;
    adapter.runAsync.mockImplementation(async (query, ...params) => {
      if (query.includes('INTO pending_completions')) throw new Error('disk full');
      return run(query, ...params);
    });
    await expect(store.recordSuccessfulGame(result, 'A')).rejects.toThrow('disk full');
    expect(await store.get('A')).toEqual({ completedBoards: [], pointsEntries: [] });
    expect(sql.prepare('SELECT * FROM pending_completions').all()).toEqual([]);
  });
  it('does not duplicate a repeated or concurrent completion or score', async () => {
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    await Promise.all([store.recordSuccessfulGame(result, 'A'), store.recordSuccessfulGame(result, 'A')]);
    expect((await store.get('A')).completedBoards).toHaveLength(1);
    expect((await store.get('A')).pointsEntries).toHaveLength(1);
    expect(sql.prepare('SELECT * FROM pending_completions').all()).toHaveLength(1);
  });
  it('rejects unsuccessful games without saving anything', async () => {
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    await expect(store.recordSuccessfulGame({ ...result, isSuccess: false }, 'A')).rejects.toThrow();
    expect(await store.get('A')).toEqual({ completedBoards: [], pointsEntries: [] });
  });
  it('imports remote progress without deleting pending or newly saved local progress', async () => {
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    await store.recordSuccessfulGame(result, 'A');
    await store.replace({ completedBoards: [], pointsEntries: [] }, 'A');
    expect((await store.get('A')).completedBoards).toHaveLength(1);
    expect((await store.get('A')).pointsEntries).toHaveLength(1);
    expect(sql.prepare('SELECT * FROM pending_completions').all()).toHaveLength(1);
    expect(await store.get('B')).toEqual({ completedBoards: [], pointsEntries: [] });
  });
  it('upgrades the existing schema without losing guest or account data', async () => {
    sql.exec(`
      CREATE TABLE completed_boards (account_id TEXT, board_id TEXT, completed_at TEXT, PRIMARY KEY(account_id, board_id));
      CREATE TABLE points_entries (id INTEGER PRIMARY KEY, account_id TEXT, board_id TEXT, points INTEGER, earned_at TEXT);
      INSERT INTO completed_boards VALUES ('A', 'old-board', '2026-01-01'), ('guest', 'guest-board', '2026-01-01');
      INSERT INTO points_entries VALUES (1, 'A', 'old-board', 50, '2026-01-01'), (2, 'A', 'old-board', 150, '2026-01-02'), (3, 'A', 'old-board', 100, '2026-01-03');
    `);
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    expect((await store.get('A')).pointsEntries[0].points).toBe(150);
    expect((await store.get('guest')).completedBoards[0].boardId).toBe('guest-board');
    expect(sql.prepare('SELECT * FROM pending_completions').all()).toEqual([{ account_id: 'A', board_id: 'old-board' }]);
    expect(sql.prepare('PRAGMA user_version').get()).toEqual({ user_version: 3 });
    expect(sql.prepare('SELECT * FROM game_attempts').all()).toEqual([]);
  });
});


describe('best score and real queue synchronization', () => {
  const session = { userId: 'A', accessToken: 'token-A' };
  async function setupServer() {
    await (await import('../src/account/session')).accountSessionStore.set(session);
    const boards = new Set<string>();
    const scores = new Map<string, number>();
    sessionBridge.api.syncProgress.mockImplementation(async payload => {
      payload.completed_boards.forEach((board: { board_id: string }) => boards.add(board.board_id));
      payload.points.forEach((entry: { board_id: string; points: number }) => scores.set(entry.board_id, Math.max(scores.get(entry.board_id) ?? -Infinity, entry.points)));
    });
    sessionBridge.api.getProgress.mockImplementation(async () => ({
      completedBoards: [...boards].map(boardId => ({ boardId, completedAt: '2026-01-01' })),
      pointsEntries: [...scores].map(([boardId, points]) => ({ boardId, points, earnedAt: '2026-01-01' })),
    }));
    const { synchronizeProgress } = await vi.importActual<typeof import('../src/progress/syncProgress')>('../src/progress/syncProgress');
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    return { boards, scores, synchronizeProgress, store };
  }
  it('keeps 700 after scores 500, 700, 600 and queues only genuine improvements', async () => {
    const { store } = await setupServer();
    for (const score of [500, 700, 600]) await store.recordSuccessfulGame({ ...result, score }, 'A');
    expect((await store.get('A')).pointsEntries.map(entry => entry.points)).toEqual([700]);
    expect(await store.getPending('A')).toEqual([{ boardId: result.boardId, points: 700 }]);
    await store.acknowledge(result.boardId, 700, 'A');
    await store.recordSuccessfulGame({ ...result, score: 600 }, 'A');
    expect(await store.getPending('A')).toEqual([]);
  });
  it('confirms successful uploads and downloads the higher score from another device', async () => {
    const { store, boards, scores, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    boards.add(result.boardId); scores.set(result.boardId, 700);
    await synchronizeProgress(session);
    expect((await store.get('A')).pointsEntries[0].points).toBe(700);
    expect(await store.getPending('A')).toEqual([]);
  });
  it.each(['offline', '401 expired'])('retains the queue after %s and retries with a new session', async message => {
    const { store, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    sessionBridge.api.syncProgress.mockRejectedValueOnce(new Error(message));
    await expect(synchronizeProgress(session)).rejects.toThrow(message);
    expect(await store.getPending('A')).toHaveLength(1);
    await (await import('../src/account/session')).accountSessionStore.set({ ...session, accessToken: 'new-token' });
    await synchronizeProgress({ ...session, accessToken: 'new-token' });
    expect(await store.getPending('A')).toEqual([]);
  });
  it('retries safely when the server stored points but the response was lost', async () => {
    const { store, scores, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    const upload = sessionBridge.api.syncProgress.getMockImplementation()!;
    sessionBridge.api.syncProgress.mockImplementationOnce(async payload => {
      await upload(payload); throw new Error('response lost');
    });
    await expect(synchronizeProgress(session)).rejects.toThrow('response lost');
    expect(await store.getPending('A')).toHaveLength(1);
    await synchronizeProgress(session);
    expect([...scores.values()]).toEqual([100]);
    expect((await store.get('A')).pointsEntries).toHaveLength(1);
    expect(await store.getPending('A')).toEqual([]);
  });
  it('keeps an improvement saved while an older score is being synchronized', async () => {
    const { store, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    const upload = sessionBridge.api.syncProgress.getMockImplementation()!;
    sessionBridge.api.syncProgress.mockImplementationOnce(async payload => {
      await upload(payload);
      await store.recordSuccessfulGame({ ...result, score: 300 }, 'A');
    });
    await synchronizeProgress(session);
    expect(await store.getPending('A')).toEqual([{ boardId: result.boardId, points: 300 }]);
    await synchronizeProgress(session);
    expect(await store.getPending('A')).toEqual([]);
  });
  it('shares concurrent requests and never acknowledges a different account', async () => {
    const { store, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    await store.recordSuccessfulGame({ ...result, score: 200 }, 'B');
    const first = synchronizeProgress(session);
    expect(synchronizeProgress(session)).toBe(first);
    await first;
    expect(sessionBridge.api.syncProgress).toHaveBeenCalledTimes(1);
    expect(sessionBridge.api.syncProgress.mock.calls[0][1]).toEqual(session);
    expect(await store.getPending('B')).toEqual([{ boardId: result.boardId, points: 200 }]);
    expect((await store.get('B')).pointsEntries[0].points).toBe(200);
  });
  it('does not acknowledge an incomplete server confirmation', async () => {
    const { store, synchronizeProgress } = await setupServer();
    await store.recordSuccessfulGame(result, 'A');
    sessionBridge.api.syncProgress.mockResolvedValue(undefined);
    await expect(synchronizeProgress(session)).rejects.toThrow('Server did not confirm');
    expect(await store.getPending('A')).toHaveLength(1);
  });
});
