import * as SQLite from 'expo-sqlite';

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync('puzzlequiz.db');
  try {
    await database.execAsync('PRAGMA journal_mode = WAL;');
    await database.withExclusiveTransactionAsync(async transaction => {
      const version = await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      if ((version?.user_version ?? 0) < 1) {
        await transaction.execAsync(`
          CREATE TABLE IF NOT EXISTS completed_boards (
            account_id TEXT NOT NULL,
            board_id TEXT NOT NULL,
            completed_at TEXT NOT NULL,
            PRIMARY KEY (account_id, board_id)
          );
          CREATE TABLE IF NOT EXISTS points_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            account_id TEXT NOT NULL,
            board_id TEXT NOT NULL,
            points INTEGER NOT NULL,
            earned_at TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS pending_completions (
            account_id TEXT NOT NULL,
            board_id TEXT NOT NULL,
            PRIMARY KEY (account_id, board_id)
          );
          INSERT OR IGNORE INTO pending_completions (account_id, board_id)
            SELECT account_id, board_id FROM completed_boards WHERE account_id <> 'guest';
          PRAGMA user_version = 1;
        `);
      }
      // Ze starszych zapisów zostaje najlepszy wynik danej planszy przed założeniem unikalnego indeksu.
      if ((version?.user_version ?? 0) < 2) {
        await transaction.execAsync(`
          DELETE FROM points_entries WHERE id IN (
            SELECT id FROM (
              SELECT id, ROW_NUMBER() OVER (
                PARTITION BY account_id, board_id ORDER BY points DESC, earned_at ASC, id ASC
              ) AS duplicate_rank FROM points_entries
            ) WHERE duplicate_rank > 1
          );
          CREATE UNIQUE INDEX IF NOT EXISTS uq_points_entries_account_board ON points_entries(account_id, board_id);
          INSERT OR IGNORE INTO pending_completions (account_id, board_id)
            SELECT account_id, board_id FROM completed_boards WHERE account_id <> 'guest';
          PRAGMA user_version = 2;
        `);
      }
      if ((version?.user_version ?? 0) < 3) {
        await transaction.execAsync(`
          CREATE TABLE IF NOT EXISTS game_attempts (
            account_id TEXT NOT NULL,
            id TEXT NOT NULL,
            board_id TEXT NOT NULL,
            finished_at TEXT NOT NULL,
            correct_answers INTEGER NOT NULL,
            errors INTEGER NOT NULL,
            quiz_revealed_pieces INTEGER NOT NULL,
            total_pieces INTEGER NOT NULL,
            max_errors INTEGER NOT NULL,
            pending_sync INTEGER NOT NULL CHECK (pending_sync IN (0, 1)),
            PRIMARY KEY (account_id, id)
          );
          PRAGMA user_version = 3;
        `);
      }
    });
    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

/** Współdzieli otwieranie bazy i migracje. Po błędzie kolejne wywołanie ponawia otwarcie. */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  databasePromise ??= openDatabase().catch(error => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}
