import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import type { GameResult } from '../src/models/game';

// Test zastępuje natywne mosty i wykonuje rzeczywiste operacje SQL, sesji, API oraz synchronizacji.
const bridges = vi.hoisted(() => ({ open: vi.fn(), secure: new Map<string, string>() }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-sqlite', () => ({ openDatabaseAsync: bridges.open }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => bridges.secure.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { bridges.secure.set(key, value); },
  deleteItemAsync: async (key: string) => { bridges.secure.delete(key); },
}));

const backend = resolve(dirname(fileURLToPath(import.meta.url)), '../../backend');
const python = resolve(backend, '../.venv/Scripts/python.exe');
function postgres(action: string, emails: string[]): unknown {
  return JSON.parse(execFileSync(python, ['tests/check_progress_postgres.py', action], {
    cwd: backend, input: JSON.stringify(emails), encoding: 'utf8', timeout: 20000,
    stdio: ['pipe', 'pipe', 'pipe'],
  }));
}

it.skipIf(process.env.POSTGRES_INTEGRATION !== '1')(
  'synchronizes real client SQLite through HTTP into PostgreSQL without duplicate scores',
  async () => {
    expect(postgres('preflight', [])).toEqual({
      database: 'postgresql', revision: '0004_game_attempts', unique_index: true,
    });
    const run = randomUUID().replaceAll('-', '');
    const emails = [`progress-sync-${run}-a@example.com`, `progress-sync-${run}-b@example.com`];
    const sql = new DatabaseSync(':memory:');
    const network = globalThis.fetch;
    let tail = Promise.resolve();
    const adapter = {
      execAsync: async (query: string) => { sql.exec(query); },
      getFirstAsync: async (query: string, ...params: Array<string | number>) => sql.prepare(query).get(...params),
      getAllAsync: async (query: string, ...params: Array<string | number>) => sql.prepare(query).all(...params),
      runAsync: async (query: string, ...params: Array<string | number>) => sql.prepare(query).run(...params),
      closeAsync: async () => { sql.close(); },
      withExclusiveTransactionAsync: async (task: (transaction: object) => Promise<void>) => {
        const operation = tail.then(async () => {
          sql.exec('BEGIN');
          try { await task(adapter); sql.exec('COMMIT'); }
          catch (error) { sql.exec('ROLLBACK'); throw error; }
        });
        tail = operation.catch(() => undefined);
        await operation;
      },
    };
    bridges.open.mockResolvedValue(adapter);
    const { apiClient } = await import('../src/services/api/client');
    const { sessionNavigation, accountSessionStore } = await import('../src/account/session');
    const { localProgressStore: store } = await import('../src/progress/progressStore');
    const { synchronizeProgress: sync } = await import('../src/progress/syncProgress');
    const result: GameResult = {
      boardId: 'solar-system', score: 500, isSuccess: true, revealedPieces: 1,
      totalPieces: 1, errors: 0, penalty: 0, completionBonus: 0,
    };
    try {
      await sessionNavigation.restore();
      const credentials = { email: emails[0], password: randomUUID(), displayName: 'Progress integration' };
      let account = await apiClient.register(credentials);
      await accountSessionStore.set(account);
      await store.recordSuccessfulGame(result, account.userId);

      // Po awarii dane i wpis do wysłania zostają w SQLite.
      vi.stubGlobal('fetch', async () => { throw new Error('Simulated offline'); });
      await expect(sync(account)).rejects.toThrow();
      expect(await store.getPending(account.userId)).toEqual([{ boardId: result.boardId, points: 500 }]);
      vi.stubGlobal('fetch', network);
      await accountSessionStore.clear();
      account = await apiClient.login(credentials);
      await accountSessionStore.set(account);
      await sync(account);
      expect(await store.getPending(account.userId)).toEqual([]);

      // Odpowiedź ginie po zatwierdzeniu na serwerze wyższego wyniku.
      await store.recordSuccessfulGame({ ...result, score: 700 }, account.userId);
      let responseLost = false;
      vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
        const response = await network(input, init);
        if (!responseLost && String(input).endsWith('/progress/points') && response.ok) {
          responseLost = true;
          await response.arrayBuffer();
          throw new Error('Simulated response loss after commit');
        }
        return response;
      });
      await expect(sync(account)).rejects.toThrow();
      expect(responseLost).toBe(true);
      expect(await store.getPending(account.userId)).toEqual([{ boardId: result.boardId, points: 700 }]);
      vi.stubGlobal('fetch', network);
      await sync(account);
      expect(await store.getPending(account.userId)).toEqual([]);

      // Ponowne żądanie lub niższy wynik nie obniża ani nie dubluje rekordu.
      for (const points of [700, 600, 700]) {
        await apiClient.syncProgress({ completed_boards: [{ board_id: result.boardId }],
          points: [{ board_id: result.boardId, points }] }, account);
      }
      const remote = await apiClient.getProgress(account);
      expect(remote.completedBoards).toHaveLength(1);
      expect(remote.pointsEntries.map(entry => entry.points)).toEqual([700]);
      expect((await apiClient.getProfile(account)).total_points).toBe(700);

      // Pusta baza lokalna odtwarza postęp z backendu.
      sql.exec('DELETE FROM pending_completions; DELETE FROM points_entries; DELETE FROM completed_boards;');
      await sync(account);
      expect((await store.get(account.userId)).pointsEntries.map(entry => entry.points)).toEqual([700]);
      await accountSessionStore.clear();
      const other = await apiClient.register({ email: emails[1], password: randomUUID(), displayName: 'Other integration account' });
      await accountSessionStore.set(other);
      await sync(other);
      expect(await store.get(other.userId)).toEqual({ completedBoards: [], pointsEntries: [] });
      expect((await store.get(account.userId)).pointsEntries.map(entry => entry.points)).toEqual([700]);

      // Bezpośredni odczyt SQL potwierdza, że żądania HTTP zapisały dane w skonfigurowanym PostgreSQL.
      expect(postgres('inspect', emails)).toEqual([
        { boards: [result.boardId], scores: [700] }, { boards: [], scores: [] },
      ]);
    } finally {
      vi.unstubAllGlobals();
      apiClient.clearSession();
      sql.close();
      // Sprzątanie według adresów e-mail obejmuje też konta założone mimo utraty odpowiedzi rejestracji.
      postgres('cleanup', emails);
    }
  }, 120000,
);
