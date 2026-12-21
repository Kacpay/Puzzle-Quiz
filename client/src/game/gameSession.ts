import type { Board, Question } from '../models/content';
import type { GameAnswer, GameConfig, GameEvent, GameResult, GameStatus } from '../models/game';

export type GameSession = {
  board: Board;
  questions: readonly Question[];
  currentQuestionIndex: number;
  errors: number;
  correctAnswers: number;
  quizRevealedPieces: number;
  penalty: number;
  score: number;
  /** Licznik dla widoku, aktualizowany razem z listą odsłoniętych pól. */
  revealedPieces: number;
  /** Identyfikatory pól używane do blokowania ponownego odsłonięcia. */
  revealedPieceIds: readonly number[];
  status: GameStatus;
  result?: GameResult;
};

export const getTotalPieces = (board: Board) => board.grid.rows * board.grid.columns;

export type RandomSource = () => number;

export function shuffleItems<T>(items: readonly T[], random: RandomSource): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
  }
  return shuffled;
}

export const createGameSession = (board: Board, boardQuestions: readonly Question[]): GameSession => ({
  board,
  questions: boardQuestions,
  currentQuestionIndex: 0,
  errors: 0,
  correctAnswers: 0,
  quizRevealedPieces: 0,
  penalty: 0,
  score: 0,
  revealedPieces: 0,
  revealedPieceIds: [],
  status: 'active',
});

/**
 * Zwraca identyfikator losowego nieodsłoniętego pola albo `null`, gdy wszystkie pola są odsłonięte.
 * Podanie własnego źródła losowości pozwala powtórzyć wybór pola w testach.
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

const makeResult = (session: GameSession, isSuccess: boolean): GameResult => ({
  boardId: session.board.id,
  score: session.score,
  totalPieces: getTotalPieces(session.board),
  isSuccess,
  errors: session.errors,
  penalty: session.penalty,
});

/** Przygotowuje wynik ukończonej rozgrywki do zapisu, korzystając z identyfikatora i daty przekazanych przez wywołującego. */
export function buildResultToSave(
  result: GameResult,
  session: GameSession,
  config: GameConfig,
  attemptId: string,
  finishedAt: string,
): GameResult {
  return {
    ...result,
    attempt: {
      id: attemptId,
      boardId: result.boardId,
      finishedAt,
      correctAnswers: session.correctAnswers,
      errors: result.errors,
      quizRevealedPieces: session.quizRevealedPieces,
      totalPieces: result.totalPieces,
      maxErrors: config.maxErrors,
    },
  };
}

function recordError(session: GameSession, penalty: number, config: GameConfig): GameSession {
  const errors = session.errors + 1;
  const score = Math.max(0, session.score - penalty);
  const next = { ...session, errors, score, penalty: session.penalty + penalty };
  if (errors < config.maxErrors) return next;
  return { ...next, status: 'failure', result: makeResult(next, false) };
}

// Odsłonięcie pola przez quiz lub ułożenie puzzla zmienia pytanie.
// Odsłonięcie ostatniego pola kończy próbę i dolicza premię.
function revealPiece(session: GameSession, pieceId: number, points: number, config: GameConfig): GameSession {
  const revealedPieceIds = [...session.revealedPieceIds, pieceId];
  const revealedPieces = revealedPieceIds.length;
  const isSuccess = revealedPieces === getTotalPieces(session.board);
  const bonus = isSuccess ? config.completionBonus : 0;
  const next: GameSession = {
    ...session,
    currentQuestionIndex: session.currentQuestionIndex + (isSuccess ? 0 : 1),
    revealedPieces,
    revealedPieceIds,
    score: session.score + points + bonus,
  };
  if (!isSuccess) return next;
  return { ...next, status: 'success', result: makeResult(next, true) };
}

function isAvailablePiece(session: GameSession, pieceId: number): boolean {
  return Number.isInteger(pieceId) && pieceId >= 0 && pieceId < getTotalPieces(session.board) &&
    !session.revealedPieceIds.includes(pieceId);
}

/**
 * Wylicza stan próby po odpowiedzi lub próbie ułożenia puzzla.
 * Zwraca ten sam obiekt, gdy zdarzenie zostaje pominięte, co pozwala useGameSession pominąć informację zwrotną.
 */
export const reduceGameSession = (
  session: GameSession,
  event: GameEvent,
  config: GameConfig,
  random: RandomSource = Math.random,
): GameSession => {
  if (session.status !== 'active') return session;

  if (event.type === 'puzzle_placed') {
    const { pieceId, fieldId } = event;
    // Zajęte pole lub odsłonięty puzzel pomijamy bez naliczania błędu.
    if (!isAvailablePiece(session, pieceId) || !isAvailablePiece(session, fieldId)) return session;
    return pieceId === fieldId
      ? revealPiece(session, pieceId, config.pointsPerPlacedPiece, config)
      : recordError(session, config.penaltyPerWrongPlacement, config);
  }

  // Identyfikator opcji przekazany przez submitAnswer porównujemy z correctOptionId bieżącego pytania.
  const question = session.questions[session.currentQuestionIndex];
  if (!question || !question.options.some((option) => option.id === event.answer)) return session;
  if (event.answer !== question.correctOptionId) {
    return recordError(session, config.penaltyPerError, config);
  }

  const piece = selectRandomUnrevealedPiece(getTotalPieces(session.board), session.revealedPieceIds, random);
  // Liczniki quizu aktualizujemy przed odsłonięciem pola, które może zakończyć próbę.
  return piece === null ? session : revealPiece({
    ...session,
    correctAnswers: session.correctAnswers + 1,
    quizRevealedPieces: session.quizRevealedPieces + 1,
  }, piece, config.pointsPerCorrectAnswer, config);
};

export const submitAnswer = (
  session: GameSession,
  answer: GameAnswer,
  config: GameConfig,
  random?: RandomSource,
): GameSession => reduceGameSession(session, { type: 'answer_submitted', answer }, config, random);
