export type CompletedBoard = {
  boardId: string;
  completedAt: string;
};

export type PointsEntry = {
  boardId: string;
  points: number;
  earnedAt: string;
};

export type GameAttempt = {
  id: string;
  boardId: string;
  finishedAt: string;
  correctAnswers: number;
  errors: number;
  quizRevealedPieces: number;
  totalPieces: number;
  maxErrors: number;
};

export type LocalProgress = {
  completedBoards: CompletedBoard[];
  pointsEntries: PointsEntry[];
  gameAttempts?: GameAttempt[];
};
