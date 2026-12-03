import { useCallback, useReducer, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { uuid } from 'expo-modules-core';

import { contentCatalog } from '../content/catalog';
import { answerFeedbackMs, gameConfig, puzzlePlacementFeedbackMs } from '../config/gameConfig';
import type { Question } from '../models/content';
import type { GameAnswer, GameResult } from '../models/game';
import { saveSuccessfulGame } from '../progress/progressService';
import { createGameSession, getTotalPieces, reduceGameSession, shuffleItems, submitAnswer, type GameSession } from './gameSession';
import { captureSessionState, isCurrentSessionState, sessionNavigation } from '../account/session';

export type AnswerFeedback = {
  kind: 'answer';
  question: Question;
  optionId: GameAnswer;
  correct: boolean;
  revealedPieceId?: number;
};

type Feedback = AnswerFeedback | { kind: 'placement'; revealedPieceId: number };
type Attempt = { session: GameSession | null; feedback?: Feedback };
type AttemptAction =
  | { type: 'answer'; question: Question; optionId: GameAnswer; randomValue: number }
  | { type: 'place_piece'; previous: GameSession; next: GameSession }
  | { type: 'feedback_elapsed'; feedback: Feedback };

type SaveState =
  | { status: 'idle' | 'saving' | 'saved' }
  | { status: 'error'; message: string };

function attemptReducer(attempt: Attempt, action: AttemptAction): Attempt {
  const { session, feedback } = attempt;
  if (action.type === 'feedback_elapsed') {
    return feedback === action.feedback ? { session } : attempt;
  }
  if (!session || feedback) return attempt;
  if (action.type === 'place_piece') {
    // Wynik obliczony przez placePiece dotyczy tylko stanu, z którego rozpoczęto umieszczanie puzzla.
    if (session !== action.previous) return attempt;
    const revealedPieceId = action.next.revealedPieceIds[session.revealedPieces];
    return {
      session: action.next,
      feedback: revealedPieceId === undefined ? undefined : { kind: 'placement', revealedPieceId },
    };
  }
  if (session.questions[session.currentQuestionIndex] !== action.question) return attempt;

  // submitAnswer przekazuje optionId do reguł gry, a zmiana liczby błędów określa informację zwrotną dla QuizPanel.
  const next = submitAnswer(session, action.optionId, gameConfig, () => action.randomValue);
  if (next === session) return attempt;
  return {
    session: next,
    feedback: {
      kind: 'answer',
      question: action.question,
      optionId: action.optionId,
      correct: next.errors === session.errors,
      revealedPieceId: next.revealedPieceIds[session.revealedPieces],
    },
  };
}

function initializeAttempt(boardId: string): Attempt {
  const board = contentCatalog.getBoardById(boardId);
  if (!board) return { session: null };
  const questions = shuffleItems(contentCatalog.getQuestionsByBoardId(boardId), Math.random);
  return { session: createGameSession(board, questions) };
}

/**
 * Wiąże próbę z planszą i tożsamością gracza z chwili montowania.
 * Po wygranej zapisuje postęp lokalnie i udostępnia GameScreen stan tego zapisu.
 */
export function useGameSession(boardId: string) {
  const playerIdentity = useRef(captureSessionState()).current;
  const isCurrentPlayer = useCallback(() => isCurrentSessionState(playerIdentity), [playerIdentity]);
  const [{ session, feedback }, dispatch] = useReducer(attemptReducer, boardId, initializeAttempt);
  const totalPieces = session ? getTotalPieces(session.board) : 0;
  // Kolejność puzzli dla panelu losujemy przy rozpoczęciu próby, zanim GameScreen odfiltruje odsłonięte pola.
  const [trayPieceOrder] = useState(() =>
    shuffleItems(Array.from({ length: totalPieces }, (_, pieceId) => pieceId), Math.random),
  );
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const [saveAttempt, retry] = useReducer((attempt: number) => attempt + 1, 0);
  const saveOperation = useRef<{
    result: GameResult;
    savedResult: GameResult;
    attempt: number;
    promise: ReturnType<typeof saveSuccessfulGame>;
  } | null>(null);
  const result = session?.result;

  useFocusEffect(useCallback(() => {
    if (!feedback || !isCurrentSessionState(playerIdentity)) return;

    const timer = setTimeout(() => {
      if (isCurrentSessionState(playerIdentity)) dispatch({ type: 'feedback_elapsed', feedback });
    }, feedback.kind === 'answer' ? answerFeedbackMs : puzzlePlacementFeedbackMs);
    const unsubscribe = sessionNavigation.subscribe(() => {
      if (!isCurrentSessionState(playerIdentity)) clearTimeout(timer);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [feedback, playerIdentity]));

  useFocusEffect(useCallback(() => {
    if (!result?.isSuccess || !session || !isCurrentPlayer()) return;
    let active = true;
    setSaveState({ status: 'saving' });
    // Ponawiane uruchomienie efektu w Strict Mode korzysta z tej samej operacji zapisu.
    if (saveOperation.current?.result !== result || saveOperation.current.attempt !== saveAttempt) {
      // Ponowienie zapisu zachowuje identyfikator i metadane tej samej ukończonej rozgrywki.
      const savedResult = saveOperation.current?.result === result ? saveOperation.current.savedResult : {
        ...result,
        attempt: {
          id: uuid.v4(),
          boardId: result.boardId,
          finishedAt: new Date().toISOString(),
          correctAnswers: session.correctAnswers,
          errors: result.errors,
          quizRevealedPieces: session.quizRevealedPieces,
          totalPieces: result.totalPieces,
          maxErrors: gameConfig.maxErrors,
        },
      };
      saveOperation.current = {
        result,
        savedResult,
        attempt: saveAttempt,
        // GameScreen może przejść do wyniku po zapisie lokalnym, podczas gdy synchronizacja trwa dalej.
        promise: saveSuccessfulGame(savedResult, { waitForSync: false }),
      };
    }
    void saveOperation.current.promise.then(
      () => {
        if (active && isCurrentPlayer()) setSaveState({ status: 'saved' });
      },
      error => {
        if (active && isCurrentPlayer()) setSaveState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Nie udało się zapisać postępu na urządzeniu.',
        });
      },
    );
    return () => { active = false; };
  }, [result, session, saveAttempt, isCurrentPlayer]));

  const answerFeedback = feedback?.kind === 'answer' ? feedback : undefined;
  // QuizPanel wyświetla poprzednie pytanie, dopóki widoczne jest oznaczenie odpowiedzi.
  const question = answerFeedback?.question ?? session?.questions[session.currentQuestionIndex];

  return {
    board: session?.board,
    session,
    question,
    feedback,
    answerFeedback,
    result: isCurrentPlayer() ? result : undefined,
    isCurrentPlayer,
    totalPieces,
    trayPieceOrder,
    maxErrors: gameConfig.maxErrors,
    saveState,
    answer: (optionId: GameAnswer) => {
      if (question && !feedback && session?.status === 'active' && isCurrentSessionState(playerIdentity)) {
        dispatch({ type: 'answer', question, optionId, randomValue: Math.random() });
      }
    },
    /** Zwraca true po odsłonięciu pola. Niepoprawne ułożenie może zużyć próbę i zwrócić false. */
    placePiece: (pieceId: number, fieldId: number) => {
      if (!session || feedback || !isCurrentSessionState(playerIdentity)) return false;
      const next = reduceGameSession(session, { type: 'puzzle_placed', pieceId, fieldId }, gameConfig);
      if (next === session) return false;
      dispatch({ type: 'place_piece', previous: session, next });
      return next.revealedPieces > session.revealedPieces;
    },
    retrySave: () => {
      if (saveState.status === 'error' && isCurrentSessionState(playerIdentity)) retry();
    },
  };
}
