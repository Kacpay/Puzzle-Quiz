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

/** Przyjmuje pytania w wylosowanej kolejności; najpierw udostępnia pytania o różnych nagrodach, potem uzupełnia wolne miejsca. */
export function createGameSession(board: Board, boardQuestions: readonly Question[], config: GameConfig): GameSession {
  const selected: Question[] = [];
  const rewards = new Set<number>();
  for (const question of boardQuestions) {
    if (selected.length >= config.maxAvailableQuestions) break;
    if (rewards.has(question.piecesToReveal)) continue;
    selected.push(question);
    rewards.add(question.piecesToReveal);
  }
  for (const question of boardQuestions) {
    if (selected.length >= config.maxAvailableQuestions) break;
    if (!selected.includes(question)) selected.push(question);
  }
  return {
    board,
    availableQuestions: selected.map((question, availabilityOrder) => ({ question, availabilityOrder })),
    remainingQuestions: boardQuestions.filter((question) => !selected.includes(question)),
    errors: 0,
    correctAnswers: 0,
    quizRevealedPieces: 0,
    penalty: 0,
    score: 0,
    revealedPieces: 0,
    revealedPieceIds: [],
    status: 'active',
  };
}

/**
 * Zwraca losowe nieodsłonięte pola bez powtórzeń, najwyżej tyle, ile pozostało pustych pól.
 * Podanie własnego źródła losowości pozwala powtórzyć wybór pól.
 */
export const selectRandomUnrevealedPieces = (
  totalPieces: number,
  revealedPieces: readonly number[],
  count: number,
  random: RandomSource = Math.random,
): number[] => {
  const available = Array.from({ length: Math.max(0, totalPieces) }, (_, index) => index)
    .filter((index) => !revealedPieces.includes(index));
  const selected: number[] = [];
  while (selected.length < count && available.length > 0) {
    const index = Math.min(available.length - 1, Math.floor(random() * available.length));
    selected.push(available.splice(index, 1)[0]);
  }
  return selected;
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
  const score = session.score - penalty;
  const next = { ...session, errors, score, penalty: session.penalty + penalty };
  if (errors < config.maxErrors) return next;
  return { ...next, status: 'failure', result: makeResult(next, false) };
}

// Jedna aktualizacja wszystkich odsłanianych pól nalicza premię za ukończenie najwyżej raz.
function revealPieces(session: GameSession, pieceIds: readonly number[], points: number, config: GameConfig): GameSession {
  const revealedPieceIds = [...session.revealedPieceIds, ...pieceIds];
  const revealedPieces = revealedPieceIds.length;
  const isSuccess = revealedPieces === getTotalPieces(session.board);
  const bonus = isSuccess ? config.completionBonus : 0;
  const score = session.score + points + bonus;
  const next: GameSession = {
    ...session,
    revealedPieces,
    revealedPieceIds,
    // Ograniczenie dopiero przy sukcesie zachowuje kary za błędy z początku rozgrywki.
    score: isSuccess ? Math.max(0, score) : score,
  };
  if (!isSuccess) return next;
  return { ...next, status: 'success', result: makeResult(next, true) };
}

// Nowe pytanie zajmuje miejsce poprzedniego, ale otrzymuje nowszą kolejność udostępnienia.
function replaceQuestion(session: GameSession, questionId: string, returnToPool = false): GameSession {
  if (session.status !== 'active') return session;
  const index = session.availableQuestions.findIndex(({ question }) => question.id === questionId);
  if (index === -1) return session;
  if (returnToPool && session.remainingQuestions.length === 0) return session;

  // Wybieramy pierwsze pasujące pytanie z kolejki utworzonej przez losowanie i późniejsze wymiany.
  const reward = session.availableQuestions[index].question.piecesToReveal;
  const matchingIndex = session.remainingQuestions.findIndex((question) => question.piecesToReveal === reward);
  const replacementIndex = matchingIndex === -1 ? 0 : matchingIndex;
  const remainingQuestions = [...session.remainingQuestions];
  const [replacement] = remainingQuestions.splice(replacementIndex, 1);
  const availableQuestions = [...session.availableQuestions];
  if (replacement) {
    // Po ułożeniu puzzla nierozwiązane pytanie wraca na koniec puli dopiero po wyborze następcy.
    if (returnToPool) remainingQuestions.push(availableQuestions[index].question);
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
  return oldest ? replaceQuestion(session, oldest.question.id, true) : session;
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
      ? replaceOldestQuestion(revealPieces(session, [pieceId], config.pointsPerPlacedPiece, config))
      : recordError(session, config.penaltyPerWrongPlacement, config);
  }

  // Identyfikator pytania chroni przed przetworzeniem odpowiedzi na pytanie, które nie jest już dostępne.
  const question = session.availableQuestions.find((entry) => entry.question.id === event.questionId)?.question;
  if (!question || !question.options.some((option) => option.id === event.answer)) return session;
  if (event.answer !== question.correctOptionId) {
    return recordError(session, config.penaltyPerError, config);
  }

  const pieces = selectRandomUnrevealedPieces(getTotalPieces(session.board), session.revealedPieceIds, question.piecesToReveal, random);
  // Liczba odpowiedzi i liczba rzeczywiście odsłoniętych pól są rejestrowane niezależnie przed ewentualnym sukcesem.
  return pieces.length === 0 ? session : replaceQuestion(revealPieces({
    ...session,
    correctAnswers: session.correctAnswers + 1,
    quizRevealedPieces: session.quizRevealedPieces + pieces.length,
  }, pieces, config.pointsPerCorrectAnswer * pieces.length, config), question.id);
};

export const submitAnswer = (
  session: GameSession,
  questionId: string,
  answer: GameAnswer,
  config: GameConfig,
  random?: RandomSource,
): GameSession => reduceGameSession(session, { type: 'answer_submitted', questionId, answer }, config, random);
