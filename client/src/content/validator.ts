import type { Board, Category, Question } from '../models/content';
import { boards } from './boards';
import { categories } from './categories';
import { questions } from './questions';

export type ContentValidationCode =
  | 'duplicate_category_id'
  | 'duplicate_board_id'
  | 'duplicate_question_id'
  | 'board_category_missing'
  | 'question_board_missing'
  | 'invalid_question_options'
  | 'invalid_pieces_to_reveal'
  | 'invalid_grid_dimensions'
  | 'invalid_puzzle_images'
  | 'insufficient_questions';

export type ContentValidationDiagnostic = {
  code: ContentValidationCode;
  message: string;
  entityId: string;
  boardId?: string;
};

export type ContentValidationResult = {
  valid: boolean;
  diagnostics: readonly ContentValidationDiagnostic[];
};

export type ContentData = {
  categories: readonly Category[];
  boards: readonly Board[];
  questions: readonly Question[];
};

const duplicateIds = (
  ids: readonly string[],
  code: ContentValidationCode,
  entityName: string,
): ContentValidationDiagnostic[] => {
  const counts = new Map<string, number>();
  ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));

  return [...counts]
    .filter(([, count]) => count > 1)
    .map(([id]) => ({
      code,
      entityId: id,
      message: `${entityName} id "${id}" is defined more than once.`,
    }));
};

/** Sprawdza spójność treści i grywalność plansz bez modyfikowania danych wejściowych. */
export const validateContent = ({
  categories: contentCategories,
  boards: contentBoards,
  questions: contentQuestions,
}: ContentData): ContentValidationResult => {
  const diagnostics: ContentValidationDiagnostic[] = [
    ...duplicateIds(
      contentCategories.map((category) => category.id),
      'duplicate_category_id',
      'Category',
    ),
    ...duplicateIds(
      contentBoards.map((board) => board.id),
      'duplicate_board_id',
      'Board',
    ),
    ...duplicateIds(
      contentQuestions.map((question) => question.id),
      'duplicate_question_id',
      'Question',
    ),
  ];

  const categoryIds = new Set(contentCategories.map((category) => category.id));
  const boardsById = new Map(contentBoards.map((board) => [board.id, board]));

  contentBoards.forEach((board) => {
    if (!categoryIds.has(board.categoryId)) {
      diagnostics.push({
        code: 'board_category_missing',
        entityId: board.id,
        message: `Board "${board.id}" references missing category "${board.categoryId}".`,
      });
    }

    const { rows, columns } = board.grid;
    if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(columns) || columns < 1) {
      diagnostics.push({
        code: 'invalid_grid_dimensions',
        entityId: board.id,
        message: `Board "${board.id}" must have positive integer grid dimensions.`,
        boardId: board.id,
      });
      return;
    }

    const pieceCount = rows * columns;
    const { pieceImages } = board;
    if (
      pieceImages !== undefined &&
      (pieceImages.length !== pieceCount || Array.from(pieceImages).some((image) => image == null))
    ) {
      diagnostics.push({
        code: 'invalid_puzzle_images',
        entityId: board.id,
        boardId: board.id,
        message: `Plansza „${board.id}” musi mieć komplet ${pieceCount} przypisanych fragmentów ilustracji.`,
      });
    }

    const boardQuestions = contentQuestions.filter((question) => question.boardId === board.id);
    const revealPotential = boardQuestions.reduce((sum, question) => sum + question.piecesToReveal, 0);
    // Indywidualne minimum liczby pytań pozwala dopuścić plansze wymagające ręcznego układania.
    const minimum = board.minimumQuestionCount;
    const sufficient = minimum === undefined
      ? revealPotential >= pieceCount
      : Number.isInteger(minimum) && minimum >= 1 && boardQuestions.length >= minimum;
    if (!sufficient) {
      diagnostics.push({
        code: 'insufficient_questions',
        entityId: board.id,
        boardId: board.id,
        message: minimum === undefined
          ? `Board "${board.id}" has a reveal potential of ${revealPotential}, but needs ${pieceCount}.`
          : `Board "${board.id}" has ${boardQuestions.length} question(s), but needs a valid minimum of ${minimum}.`,
      });
    }
  });

  contentQuestions.forEach((question) => {
    const board = boardsById.get(question.boardId);
    if (!board) {
      diagnostics.push({
        code: 'question_board_missing',
        entityId: question.id,
        boardId: question.boardId,
        message: `Question "${question.id}" references missing board "${question.boardId}".`,
      });
    }

    if (!Number.isInteger(question.piecesToReveal) || question.piecesToReveal < 1 ||
      (board && question.piecesToReveal > board.grid.rows * board.grid.columns)) {
      diagnostics.push({
        code: 'invalid_pieces_to_reveal',
        entityId: question.id,
        boardId: question.boardId,
        message: `Question "${question.id}" must reveal a positive integer number of pieces within the board size.`,
      });
    }

    const requiredOptionCount = Math.min(5, question.piecesToReveal + 2);
    if (
      question.type !== 'single_choice' ||
      !Array.isArray(question.options) ||
      question.options.length !== requiredOptionCount ||
      Array.from(question.options).some((option) =>
        typeof option?.id !== 'string' || !option.id.trim() ||
        typeof option.label !== 'string' || !option.label.trim(),
      ) ||
      new Set(question.options.map(({ id }) => id.trim())).size !== question.options.length ||
      new Set(question.options.map(({ label }) => label.trim().toLowerCase())).size !== question.options.length ||
      !question.options.some(({ id }) => id === question.correctOptionId)
    ) {
      diagnostics.push({
        code: 'invalid_question_options',
        entityId: question.id,
        boardId: question.boardId,
        message: `Question "${question.id}" must have ${requiredOptionCount} distinct options and one valid correct option ID.`,
      });
    }
  });

  return {
    valid: diagnostics.length === 0,
    diagnostics,
  };
};

export const validateLocalContent = (): ContentValidationResult =>
  validateContent({ categories, boards, questions });
