import type {
  CompletedBoard,
  LocalProgress,
  PointsEntry,
} from '../../models/progress';

/**
 * Wire representation returned by GET /api/v1/progress.
 *
 * The API uses snake_case and includes database ids. Database ids are
 * intentionally not copied into the device model: boardId is the stable
 * client-side identity used for reconciliation.
 */
export type BackendCompletedBoard = {
  id: string;
  board_id: string;
  completed_at: string;
};

export type BackendPointsEntry = {
  id: string;
  board_id: string;
  points: number;
  earned_at: string;
};

export type BackendProgressResponse = {
  completed_boards: BackendCompletedBoard[];
  points: BackendPointsEntry[];
};

/**
 * Payloads accepted by the two current write endpoints.
 *
 * The current backend does not expose a bulk-sync route. This envelope is
 * therefore a typed contract for the sync orchestrator, which calls
 * POST /completed-boards and POST /points for each item.
 */
export type BackendProgressSyncPayload = {
  completed_boards: Array<{ board_id: string }>;
  points: Array<{ board_id: string; points: number }>;
};

export function toBackendProgressPayload(
  progress: LocalProgress,
): BackendProgressSyncPayload {
  return {
    // A completed board is a set item. Keep the first item if malformed
    // storage contains duplicates; the backend endpoint is idempotent by
    // (user_id, board_id).
    completed_boards: uniqueCompletedBoards(progress.completedBoards).map(
      ({ boardId }) => ({ board_id: boardId }),
    ),
    // A score is unique per board; keep the best value.
    points: bestPoints(progress.pointsEntries).map(({ boardId, points }) => ({
      board_id: boardId,
      points,
    })),
  };
}

export function fromBackendProgress(
  response: BackendProgressResponse,
): LocalProgress {
  return {
    completedBoards: uniqueCompletedBoards(
      response.completed_boards.map(toLocalCompletedBoard),
    ),
    pointsEntries: bestPoints(response.points.map(toLocalPointsEntry)),
  };
}

function toLocalCompletedBoard(item: BackendCompletedBoard): CompletedBoard {
  return { boardId: item.board_id, completedAt: item.completed_at };
}

function toLocalPointsEntry(item: BackendPointsEntry): PointsEntry {
  return {
    boardId: item.board_id,
    points: item.points,
    earnedAt: item.earned_at,
  };
}

function uniqueCompletedBoards(
  boards: CompletedBoard[],
): CompletedBoard[] {
  const seen = new Set<string>();
  return boards.filter((board) => {
    if (seen.has(board.boardId)) return false;
    seen.add(board.boardId);
    return true;
  });
}

function bestPoints(entries: PointsEntry[]): PointsEntry[] {
  const best = new Map<string, PointsEntry>();
  for (const entry of entries) {
    const previous = best.get(entry.boardId);
    if (!previous || entry.points > previous.points) best.set(entry.boardId, entry);
  }
  return [...best.values()];
}
