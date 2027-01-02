import { contentCatalog } from '../content/catalog';
import type { LocalProgress } from '../models/progress';

export type BoardAvailability = 'completed' | 'available' | 'locked';

/**
 * Wyznacza statusy plansz w kategorii na podstawie lokalnych ukończeń.
 * Przy braku odczytanego postępu zwraca jedynie statusy plansz testowych.
 */
export function getBoardAvailability(categoryId: string, progress: LocalProgress | null) {
  const boards = contentCatalog.getBoardsByCategoryId(categoryId);
  const targetBoards = contentCatalog.getTargetBoards().filter(board => board.categoryId === categoryId);
  const targetIds = new Set(targetBoards.map(board => board.id));
  const completedIds = new Set(progress?.completedBoards.map(board => board.boardId));
  const availability = new Map<string, BoardAvailability>();

  for (const board of boards) {
    if (!targetIds.has(board.id)) {
      availability.set(board.id, completedIds.has(board.id) ? 'completed' : 'available');
    }
  }
  if (!progress) return availability;

  // Najdalsze ukończenie udostępnia także wcześniejsze plansze i jedną kolejną.
  const lastCompletedIndex = targetBoards.reduce(
    (last, board, index) => completedIds.has(board.id) ? index : last, -1,
  );
  targetBoards.forEach((board, index) => {
    availability.set(board.id, completedIds.has(board.id) ? 'completed' :
      index <= lastCompletedIndex + 1 ? 'available' : 'locked');
  });
  return availability;
}
