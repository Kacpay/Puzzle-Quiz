import { expect, it } from 'vitest';
import { contentCatalog } from '../src/content/catalog';
import { validateLocalContent } from '../src/content/validator';

it('keeps local category, board and question relationships accessible after the move', () => {
  const boards = contentCatalog.getBoards();
  expect(boards.length).toBeGreaterThan(0);
  for (const board of boards) {
    expect(contentCatalog.getCategoryById(board.categoryId)).toBeDefined();
    expect(contentCatalog.getBoardsByCategoryId(board.categoryId)).toContain(board);
    expect(contentCatalog.getBoardById(board.id)).toBe(board);
    expect(contentCatalog.getQuestionsByBoardId(board.id).length).toBeGreaterThanOrEqual(board.minimumQuestionCount ?? board.grid.rows * board.grid.columns);
  }
  expect(validateLocalContent().diagnostics).toEqual([]);
});
