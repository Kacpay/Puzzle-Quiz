import type { Board, Category } from '../models/content';
import type { LocalProgress } from '../models/progress';

export type CategoryProgress = {
  categoryId: string;
  name: string;
  completedBoardsCount: number;
  totalBoardsCount: number;
  completionPercentage: number;
};

export type PlayerStatistics = {
  totalPoints: number;
  completedBoardsCount: number;
  totalBoardsCount: number;
  completionPercentage: number;
  largestCompletedGrid: Board['grid'] | null;
  completedGrids: readonly Board['grid'][];
  bestBoardScore: number | null;
  categoryProgress: CategoryProgress[];
};

function completionPercentage(completed: number, total: number): number {
  return total === 0 ? 0 : completed / total * 100;
}

/** Wyznacza statystyki wyłącznie dla przekazanego katalogu docelowego, bez modyfikowania zapisanego postępu. */
export function calculatePlayerStatistics(
  progress: LocalProgress,
  boards: readonly Board[],
  categories: readonly Category[],
): PlayerStatistics {
  const completedIds = new Set(progress.completedBoards.map(({ boardId }) => boardId));
  const completed = boards.filter(({ id }) => completedIds.has(id));
  const targetCompletedIds = new Set(completed.map(({ id }) => id));
  const bestScores = new Map<string, number>();

  for (const { boardId, points } of progress.pointsEntries) {
    if (!targetCompletedIds.has(boardId)) continue;
    bestScores.set(boardId, Math.max(bestScores.get(boardId) ?? points, points));
  }

  let largestCompletedGrid: Board['grid'] | null = null;
  for (const { grid } of completed) {
    if (!largestCompletedGrid || grid.rows * grid.columns > largestCompletedGrid.rows * largestCompletedGrid.columns) {
      largestCompletedGrid = grid;
    }
  }

  const scores = [...bestScores.values()];
  return {
    totalPoints: scores.reduce((sum, points) => sum + points, 0),
    completedBoardsCount: completed.length,
    totalBoardsCount: boards.length,
    completionPercentage: completionPercentage(completed.length, boards.length),
    largestCompletedGrid,
    completedGrids: completed.map(({ grid }) => grid),
    bestBoardScore: scores.length ? Math.max(...scores) : null,
    categoryProgress: categories.map(({ id, name }) => {
      const categoryBoards = boards.filter(({ categoryId }) => categoryId === id);
      const completedCount = categoryBoards.filter(({ id: boardId }) => targetCompletedIds.has(boardId)).length;
      return {
        categoryId: id,
        name,
        completedBoardsCount: completedCount,
        totalBoardsCount: categoryBoards.length,
        completionPercentage: completionPercentage(completedCount, categoryBoards.length),
      };
    }),
  };
}
