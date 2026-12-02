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
  const boardIds = new Set(contentBoards.map((board) => board.id));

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

    const questionCount = contentQuestions.filter((question) => question.boardId === board.id).length;
    // Domyślnie quiz pozwala odkryć wszystkie pola; krótszą pulę ustalamy osobno dla wybranych plansz.
    const minimumQuestionCount = board.minimumQuestionCount ?? pieceCount;
    if (!Number.isInteger(minimumQuestionCount) || minimumQuestionCount < 1 || questionCount < minimumQuestionCount) {
      diagnostics.push({
        code: 'insufficient_questions',
        entityId: board.id,
        boardId: board.id,
        message: `Board "${board.id}" has ${questionCount} question(s), but needs a valid minimum of ${minimumQuestionCount}.`,
      });
    }
  });

  contentQuestions.forEach((question) => {
    if (!boardIds.has(question.boardId)) {
      diagnostics.push({
        code: 'question_board_missing',
        entityId: question.id,
        boardId: question.boardId,
        message: `Question "${question.id}" references missing board "${question.boardId}".`,
      });
    }

    if (
      question.type !== 'single_choice' ||
      !Array.isArray(question.options) ||
      question.options.length !== 3 ||
      Array.from(question.options).some((option) =>
        typeof option?.id !== 'string' || !option.id.trim() ||
        typeof option.label !== 'string' || !option.label.trim(),
      ) ||
      new Set(question.options.map(({ id }) => id.trim())).size !== 3 ||
      new Set(question.options.map(({ label }) => label.trim().toLowerCase())).size !== 3 ||
      !question.options.some(({ id }) => id === question.correctOptionId)
    ) {
      diagnostics.push({
        code: 'invalid_question_options',
        entityId: question.id,
        boardId: question.boardId,
        message: `Question "${question.id}" must have three distinct options and one valid correct option ID.`,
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

export const isLocalContentValid = (): boolean => validateLocalContent().valid;
