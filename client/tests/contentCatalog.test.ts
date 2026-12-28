import { describe, expect, it } from 'vitest';
import { contentCatalog } from '../src/content/catalog';
import { validateContent, validateLocalContent } from '../src/content/validator';
import type { Board, Category, Question } from '../src/models/content';

const category: Category = { id: 'test', name: 'Test', description: 'Test category', icon: 'test' };
const board: Board = {
  id: 'test-board', categoryId: category.id, name: 'Test board', description: 'Test board',
  grid: { rows: 2, columns: 2 },
};
const question = (id: string, piecesToReveal: number, optionCount = Math.min(5, piecesToReveal + 2)): Question => ({
  id,
  boardId: board.id,
  type: 'single_choice',
  text: `Question ${id}`,
  piecesToReveal,
  options: Array.from({ length: optionCount }, (_, index) => ({ id: `option-${index}`, label: `Option ${index}` })),
  correctOptionId: 'option-0',
});
const validate = (questions: readonly Question[], testBoard = board) =>
  validateContent({ categories: [category], boards: [testBoard], questions });

it('keeps local category, board and question relationships accessible', () => {
  const boards = contentCatalog.getBoards();
  expect(boards.length).toBeGreaterThan(0);
  for (const board of boards) {
    expect(contentCatalog.getCategoryById(board.categoryId)).toBeDefined();
    expect(contentCatalog.getBoardsByCategoryId(board.categoryId)).toContain(board);
    expect(contentCatalog.getBoardById(board.id)).toBe(board);
    const questions = contentCatalog.getQuestionsByBoardId(board.id);
    expect(questions.every((question) => question.boardId === board.id)).toBe(true);
    if (board.minimumQuestionCount !== undefined) {
      expect(questions.length).toBeGreaterThanOrEqual(board.minimumQuestionCount);
    } else {
      expect(questions.reduce((sum, question) => sum + question.piecesToReveal, 0))
        .toBeGreaterThanOrEqual(board.grid.rows * board.grid.columns);
    }
  }
  expect(validateLocalContent()).toEqual({ valid: true, diagnostics: [] });
});

it.each(['blue-planet', 'gift-of-the-nile'])('keeps the approved question rewards for %s', (boardId) => {
  const questions = contentCatalog.getQuestionsByBoardId(boardId);
  expect(questions).toHaveLength(12);
  expect(questions.filter((question) => question.piecesToReveal === 1)).toHaveLength(8);
  expect(questions.filter((question) => question.piecesToReveal === 2)).toHaveLength(4);
  expect(questions.reduce((sum, question) => sum + question.piecesToReveal, 0)).toBe(16);
});

describe('Content validation - question rewards and options', () => {
  it.each([[1, 3], [2, 4], [3, 5], [4, 5]])('accepts a reward of %i pieces with %i options', (reward, options) => {
    const result = validate([question('q', reward, options)], { ...board, minimumQuestionCount: 1 });
    expect(result).toEqual({ valid: true, diagnostics: [] });
  });

  it.each([[1, 4], [2, 3], [3, 4], [4, 6]])('rejects a reward of %i pieces with %i options', (reward, options) => {
    const result = validate([question('q', reward, options)], { ...board, minimumQuestionCount: 1 });
    expect(result.valid).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_question_options', entityId: 'q' }));
  });

  it.each([0, -1, 1.5, 5])('rejects an invalid reward of %s pieces', (reward) => {
    const result = validate([question('q', reward, 5)], { ...board, minimumQuestionCount: 1 });
    expect(result.valid).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_pieces_to_reveal', entityId: 'q' }));
  });

  it('rejects duplicate option IDs, duplicate labels and a missing correct option', () => {
    const valid = question('q', 1);
    const invalidQuestions: Question[] = [
      { ...valid, options: [valid.options[0], { ...valid.options[1], id: valid.options[0].id }, valid.options[2]] },
      { ...valid, options: [valid.options[0], { ...valid.options[1], label: '  OPTION 0  ' }, valid.options[2]] },
      { ...valid, correctOptionId: 'missing' },
    ];
    for (const invalid of invalidQuestions) {
      const result = validate([invalid], { ...board, minimumQuestionCount: 1 });
      expect(result.valid).toBe(false);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_question_options', entityId: 'q' }));
    }
  });
});

describe('Content validation - question pool sufficiency', () => {
  it('accepts a pool whose combined reward covers the board even with fewer questions than fields', () => {
    expect(validate([question('one', 1), question('three', 3)])).toEqual({ valid: true, diagnostics: [] });
  });

  it('rejects insufficient reveal potential by default', () => {
    const result = validate([question('one', 1), question('two', 2)]);
    expect(result.valid).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'insufficient_questions', boardId: board.id }));
  });

  it('accepts a shorter pool only when the explicit minimum question count is satisfied', () => {
    const questions = [question('one', 1), question('two', 1)];
    expect(validate(questions, { ...board, minimumQuestionCount: 2 })).toEqual({ valid: true, diagnostics: [] });
    const result = validate(questions, { ...board, minimumQuestionCount: 3 });
    expect(result.valid).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'insufficient_questions', boardId: board.id }));
  });
});
