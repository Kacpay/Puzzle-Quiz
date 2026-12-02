import { achievements, boards, categories, questions } from './index';
import type { Achievement, Board, Category, Question } from '../models/content';

export interface ContentRepository {
  getCategories(): readonly Category[];
  getCategoryById(categoryId: string): Category | undefined;
  getBoards(): readonly Board[];
  getTargetBoards(): readonly Board[];
  getBoardsByCategoryId(categoryId: string): readonly Board[];
  getBoardById(boardId: string): Board | undefined;
  getQuestionsByBoardId(boardId: string): readonly Question[];
  getAchievements(): readonly Achievement[];
}

export const contentCatalog: ContentRepository = {
  getCategories: () => categories,
  getCategoryById: (categoryId) => categories.find((category) => category.id === categoryId),
  getBoards: () => boards,
  // Siatki 2 × 2 służą wyłącznie do testów i nie wchodzą do katalogu docelowego.
  getTargetBoards: () => boards.filter(({ grid }) => grid.rows !== 2 || grid.columns !== 2),
  getBoardsByCategoryId: (categoryId) => boards.filter((board) => board.categoryId === categoryId),
  getBoardById: (boardId) => boards.find((board) => board.id === boardId),
  getQuestionsByBoardId: (boardId) => questions.filter((question) => question.boardId === boardId),
  getAchievements: () => achievements,
};
