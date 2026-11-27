import type {
  CompletedBoard,
  LocalProgress,
  PointsEntry,
} from '../../models/progress';

/** Dane z GET /api/v1/progress. Przy scalaniu postępu klient identyfikuje planszę przez boardId. */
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

/** Klient API rozdziela te dane na żądania POST /completed-boards i POST /points. */
export type BackendProgressSyncPayload = {
  completed_boards: Array<{ board_id: string }>;
  points: Array<{ board_id: string; points: number }>;
};

export function toBackendProgressPayload(
  progress: LocalProgress,
): BackendProgressSyncPayload {
  return {
    completed_boards: uniqueCompletedBoards(progress.completedBoards).map(
      ({ boardId }) => ({ board_id: boardId }),
    ),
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
