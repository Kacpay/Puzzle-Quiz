import { getDatabase } from '../storage/database';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { GameResult } from '../models/game';
import type { LocalProgress } from '../models/progress';

export const GUEST_ACCOUNT_ID = 'guest';

async function readProgress(database: SQLiteDatabase, accountId: string): Promise<LocalProgress> {
  const boards = await database.getAllAsync<{ board_id: string; completed_at: string }>(
    'SELECT board_id, completed_at FROM completed_boards WHERE account_id = ? ORDER BY completed_at', accountId,
  );
  const points = await database.getAllAsync<{ board_id: string; points: number; earned_at: string }>(
    'SELECT board_id, points, earned_at FROM points_entries WHERE account_id = ? ORDER BY earned_at', accountId,
  );
  return {
    completedBoards: boards.map(row => ({ boardId: row.board_id, completedAt: row.completed_at })),
    pointsEntries: points.map(row => ({ boardId: row.board_id, points: row.points, earnedAt: row.earned_at })),
  };
}

export type PendingCompletion = { boardId: string; points?: number };

export const localProgressStore = {
  async get(accountId: string): Promise<LocalProgress> {
    return readProgress(await getDatabase(), accountId);
  },

  async getPending(accountId: string): Promise<PendingCompletion[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{ board_id: string; points: number | null }>(`
      SELECT pending.board_id, points.points FROM pending_completions pending
      LEFT JOIN points_entries points ON points.account_id = pending.account_id AND points.board_id = pending.board_id
      WHERE pending.account_id = ? ORDER BY pending.board_id`, accountId);
    return rows.map(row => ({ boardId: row.board_id, ...(row.points === null ? {} : { points: row.points }) }));
  },

  async acknowledge(boardId: string, confirmedPoints: number | undefined, accountId: string): Promise<void> {
    const database = await getDatabase();
    await database.withExclusiveTransactionAsync(async transaction => {
      const current = await transaction.getFirstAsync<{ points: number }>(
        'SELECT points FROM points_entries WHERE account_id = ? AND board_id = ?', accountId, boardId,
      );
      // Wyższy wynik zapisany podczas żądania musi pozostać w kolejce.
      if (current && (confirmedPoints === undefined || current.points > confirmedPoints)) return;
      await transaction.runAsync('DELETE FROM pending_completions WHERE account_id = ? AND board_id = ?', accountId, boardId);
    });
  },

  async replace(progress: LocalProgress, accountId: string): Promise<LocalProgress> {
    const database = await getDatabase();
    await database.withExclusiveTransactionAsync(async transaction => {
      for (const board of progress.completedBoards) {
        await transaction.runAsync(
          'INSERT OR IGNORE INTO completed_boards (account_id, board_id, completed_at) VALUES (?, ?, ?)',
          accountId, board.boardId, board.completedAt,
        );
      }
      for (const entry of progress.pointsEntries) {
        await transaction.runAsync(`
          INSERT INTO points_entries (account_id, board_id, points, earned_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(account_id, board_id) DO UPDATE SET points = excluded.points, earned_at = excluded.earned_at
          WHERE excluded.points > points_entries.points`, accountId, entry.boardId, entry.points, entry.earnedAt);
      }
    });
    return this.get(accountId);
  },

  async recordSuccessfulGame(result: GameResult, accountId: string): Promise<LocalProgress> {
    if (!result.isSuccess) throw new Error('Only successful games can be saved.');
    const database = await getDatabase();
    await database.withExclusiveTransactionAsync(async transaction => {
      const now = new Date().toISOString();
      const inserted = await transaction.runAsync(
        'INSERT OR IGNORE INTO completed_boards (account_id, board_id, completed_at) VALUES (?, ?, ?)',
        accountId, result.boardId, now,
      );
      const improved = await transaction.runAsync(`
        INSERT INTO points_entries (account_id, board_id, points, earned_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(account_id, board_id) DO UPDATE SET points = excluded.points, earned_at = excluded.earned_at
        WHERE excluded.points > points_entries.points`, accountId, result.boardId, result.score, now);
      // synchronizeProgress odczytuje tę kolejkę. Zapisujemy wpis w tej samej transakcji co ukończenie i punkty.
      if (accountId !== GUEST_ACCOUNT_ID && (inserted.changes > 0 || improved.changes > 0)) {
        await transaction.runAsync(
          'INSERT OR IGNORE INTO pending_completions (account_id, board_id) VALUES (?, ?)', accountId, result.boardId,
        );
      }
    });
    return this.get(accountId);
  },
};
