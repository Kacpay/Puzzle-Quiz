export type CompletedBoard = {
  boardId: string;
  completedAt: string;
};

export type PointsEntry = {
  boardId: string;
  points: number;
  earnedAt: string;
};

export type LocalProgress = {
  completedBoards: CompletedBoard[];
  pointsEntries: PointsEntry[];
};
