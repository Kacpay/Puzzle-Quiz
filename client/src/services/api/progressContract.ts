import type {
  CompletedBoard,
  GameAttempt,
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
  game_attempts?: BackendGameAttempt[];
};

export type BackendGameAttempt = {
  id: string;
  board_id: string;
  finished_at: string;
  correct_answers: number;
  errors: number;
  quiz_revealed_pieces: number;
  total_pieces: number;
  max_errors: number;
};

/** Klient API rozdziela postęp na żądania zapisu ukończeń, punktów i rozgrywek. */
export type BackendProgressSyncPayload = {
  completed_boards: Array<{ board_id: string }>;
  points: Array<{ board_id: string; points: number }>;
  game_attempts?: BackendGameAttempt[];
};

export function toBackendGameAttempt(attempt: GameAttempt): BackendGameAttempt {
  return {
    id: attempt.id, board_id: attempt.boardId, finished_at: attempt.finishedAt,
    correct_answers: attempt.correctAnswers, errors: attempt.errors,
    quiz_revealed_pieces: attempt.quizRevealedPieces, total_pieces: attempt.totalPieces,
    max_errors: attempt.maxErrors,
  };
}

function toLocalGameAttempt(attempt: BackendGameAttempt): GameAttempt {
  return {
    id: attempt.id, boardId: attempt.board_id, finishedAt: attempt.finished_at,
    correctAnswers: attempt.correct_answers, errors: attempt.errors,
    quizRevealedPieces: attempt.quiz_revealed_pieces, totalPieces: attempt.total_pieces,
    maxErrors: attempt.max_errors,
  };
}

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
    ...(progress.gameAttempts?.length ? { game_attempts: progress.gameAttempts.map(toBackendGameAttempt) } : {}),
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
    ...(response.game_attempts?.length ? { gameAttempts: response.game_attempts.map(toLocalGameAttempt) } : {}),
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
