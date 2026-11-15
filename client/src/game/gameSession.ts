import type { Board, Question } from '../models/content';
import type { GameAnswer, GameConfig, GameEvent, GameResult, GameStatus, MatchingAnswer } from '../models/game';

export type GameSession = {
  board: Board;
  questions: readonly Question[];
  currentQuestionIndex: number;
  errors: number;
  score: number;
  /** Number of pieces currently visible (kept for screen-facing consumers). */
  revealedPieces: number;
  /** Grid positions already selected, used to prevent duplicate reveals. */
  revealedPieceIds: readonly number[];
  status: GameStatus;
  result?: GameResult;
};

export type GameState = GameSession;

export const getTotalPieces = (board: Board) => board.grid.rows * board.grid.columns;

export type RandomSource = () => number;

export const createGameSession = (board: Board, boardQuestions: readonly Question[]): GameSession => ({
  board,
  questions: boardQuestions,
  currentQuestionIndex: 0,
  errors: 0,
  score: 0,
  revealedPieces: 0,
  revealedPieceIds: [],
  status: 'active',
});

/**
 * Chooses an unrevealed grid position. Supplying a random source makes this
 * deterministic in tests and keeps randomness outside the state transition.
 */
export const selectRandomUnrevealedPiece = (
  totalPieces: number,
  revealedPieces: readonly number[],
  random: RandomSource = Math.random,
): number | null => {
  const available = Array.from({ length: Math.max(0, totalPieces) }, (_, index) => index)
    .filter((index) => !revealedPieces.includes(index));
  if (available.length === 0) return null;
  const index = Math.min(available.length - 1, Math.floor(random() * available.length));
  return available[index];
};

const sameMatchingAnswer = (question: Extract<Question, { type: 'matching' }>, answer: MatchingAnswer) =>
  question.pairs.length === answer.length &&
  question.pairs.every((pair) => answer.some((candidate) => candidate.left === pair.left && candidate.right === pair.right));

export const isAnswerCorrect = (question: Question, answer: GameAnswer): boolean => {
  if (question.type === 'matching') {
    return Array.isArray(answer) && sameMatchingAnswer(question, answer);
  }
  return typeof answer === 'string' && answer === question.correctOptionId;
};

const makeResult = (session: GameSession, config: GameConfig, isSuccess: boolean, completionBonus: number): GameResult => ({
  boardId: session.board.id,
  score: session.score,
  revealedPieces: session.revealedPieces,
  totalPieces: getTotalPieces(session.board),
  isSuccess,
  errors: session.errors,
  penalty: session.errors * config.penaltyPerError,
  completionBonus,
});

export const reduceGameSession = (
  session: GameSession,
  event: GameEvent,
  config: GameConfig,
  random: RandomSource = Math.random,
): GameSession => {
  if (event.type === 'retry') {
    return session.status === 'failure'
      ? createGameSession(session.board, session.questions)
      : session;
  }
  if (session.status !== 'active' || session.questions.length === 0) return session;

  const question = session.questions[session.currentQuestionIndex % session.questions.length];
  if (!isAnswerCorrect(question, event.answer)) {
    const errors = session.errors + 1;
    const score = Math.max(0, session.score - config.penaltyPerError);
    const next = { ...session, errors, score };
    if (errors < config.maxErrors) return next;
    const result = makeResult(next, config, false, 0);
    return { ...next, status: 'failure', result };
  }

  const piece = selectRandomUnrevealedPiece(getTotalPieces(session.board), session.revealedPieceIds, random);
  const revealedPieceIds = piece === null ? session.revealedPieceIds : [...session.revealedPieceIds, piece];
  const revealedPieces = revealedPieceIds.length;
  const isSuccess = revealedPieces === getTotalPieces(session.board);
  const score = session.score + config.pointsPerCorrectAnswer + (isSuccess ? config.completionBonus : 0);
  const next: GameSession = {
    ...session,
    currentQuestionIndex: (session.currentQuestionIndex + 1) % session.questions.length,
    revealedPieces,
    revealedPieceIds,
    score,
  };
  if (!isSuccess) return next;
  const result = makeResult(next, config, true, config.completionBonus);
  return { ...next, status: 'success', result };
};

export const submitAnswer = (
  session: GameSession,
  answer: GameAnswer,
  config: GameConfig,
  random?: RandomSource,
): GameSession => reduceGameSession(session, { type: 'answer_submitted', answer }, config, random);

export const createPreviewResult = (board: Board, success: boolean, score: number): GameResult => ({
  boardId: board.id,
  score,
  revealedPieces: success ? getTotalPieces(board) : 0,
  totalPieces: getTotalPieces(board),
  isSuccess: success,
  errors: 0,
  penalty: 0,
  completionBonus: 0,
});
