import type { Board, Question } from '../models/content';
import type { GameAnswer, GameConfig, GameEvent, GameResult, GameStatus } from '../models/game';

type AvailableQuestion = {
  question: Question;
  availabilityOrder: number;
};

export type GameSession = {
  board: Board;
  availableQuestions: readonly AvailableQuestion[];
  remainingQuestions: readonly Question[];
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

/** Przyjmuje pytania w wylosowanej kolejności i udostępnia początkowy zestaw zgodnie z konfiguracją. */
export const createGameSession = (board: Board, boardQuestions: readonly Question[], config: GameConfig): GameSession => ({
  board,
  availableQuestions: boardQuestions.slice(0, config.maxAvailableQuestions).map((question, availabilityOrder) => ({
    question, availabilityOrder,
  })),
  remainingQuestions: boardQuestions.slice(config.maxAvailableQuestions),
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

// Odsłonięcie ostatniego pola kończy próbę i dolicza premię.
function revealPiece(session: GameSession, pieceId: number, points: number, config: GameConfig): GameSession {
  const revealedPieceIds = [...session.revealedPieceIds, pieceId];
  const revealedPieces = revealedPieceIds.length;
  const isSuccess = revealedPieces === getTotalPieces(session.board);
  const bonus = isSuccess ? config.completionBonus : 0;
  const next: GameSession = {
    ...session,
    revealedPieces,
    revealedPieceIds,
    score: session.score + points + bonus,
  };
  if (!isSuccess) return next;
  return { ...next, status: 'success', result: makeResult(next, true) };
}

// Nowe pytanie zajmuje miejsce poprzedniego, ale otrzymuje nowszą kolejność udostępnienia.
function replaceQuestion(session: GameSession, questionId: string): GameSession {
  if (session.status !== 'active') return session;
  const index = session.availableQuestions.findIndex(({ question }) => question.id === questionId);
  if (index === -1) return session;

  const [replacement, ...remainingQuestions] = session.remainingQuestions;
  const availableQuestions = [...session.availableQuestions];
  if (replacement) {
    const availabilityOrder = Math.max(...availableQuestions.map((entry) => entry.availabilityOrder)) + 1;
    availableQuestions[index] = { question: replacement, availabilityOrder };
  } else {
    availableQuestions.splice(index, 1);
  }
  return { ...session, availableQuestions, remainingQuestions };
}

function replaceOldestQuestion(session: GameSession): GameSession {
  const oldest = session.availableQuestions.reduce<AvailableQuestion | undefined>((oldest, entry) =>
    !oldest || entry.availabilityOrder < oldest.availabilityOrder ? entry : oldest, undefined);
  return oldest ? replaceQuestion(session, oldest.question.id) : session;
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
      ? replaceOldestQuestion(revealPiece(session, pieceId, config.pointsPerPlacedPiece, config))
      : recordError(session, config.penaltyPerWrongPlacement, config);
  }

  // Identyfikator pytania chroni przed przetworzeniem odpowiedzi na pytanie, które nie jest już dostępne.
  const question = session.availableQuestions.find((entry) => entry.question.id === event.questionId)?.question;
  if (!question || !question.options.some((option) => option.id === event.answer)) return session;
  if (event.answer !== question.correctOptionId) {
    return recordError(session, config.penaltyPerError, config);
  }

  const piece = selectRandomUnrevealedPiece(getTotalPieces(session.board), session.revealedPieceIds, random);
  // Liczniki quizu aktualizujemy przed odsłonięciem pola, które może zakończyć próbę.
  return piece === null ? session : replaceQuestion(revealPiece({
    ...session,
    correctAnswers: session.correctAnswers + 1,
    quizRevealedPieces: session.quizRevealedPieces + 1,
  }, piece, config.pointsPerCorrectAnswer, config), question.id);
};

export const submitAnswer = (
  session: GameSession,
  questionId: string,
  answer: GameAnswer,
  config: GameConfig,
  random?: RandomSource,
): GameSession => reduceGameSession(session, { type: 'answer_submitted', questionId, answer }, config, random);
