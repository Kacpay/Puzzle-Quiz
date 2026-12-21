import { useCallback, useReducer, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { contentCatalog } from '../content/catalog';
import { answerFeedbackMs, gameConfig, puzzlePlacementFeedbackMs } from '../config/gameConfig';
import type { Question } from '../models/content';
import type { GameAnswer } from '../models/game';
import { createGameSession, getTotalPieces, reduceGameSession, shuffleItems, submitAnswer, type GameSession } from './gameSession';
import { captureSessionState, isCurrentSessionState, sessionNavigation } from '../account/session';
import { useGameResultSave } from './useGameResultSave';

export type AnswerFeedback = {
  kind: 'answer';
  question: Question;
  optionId: GameAnswer;
  correct: boolean;
  revealedPieceId?: number;
};

type Feedback = AnswerFeedback | { kind: 'placement'; revealedPieceId: number };
type GameplayState = { session: GameSession | null; feedback?: Feedback };
type GameplayAction =
  | { type: 'answer'; question: Question; optionId: GameAnswer; randomValue: number }
  | { type: 'place_piece'; previous: GameSession; next: GameSession }
  | { type: 'feedback_elapsed'; feedback: Feedback };

function gameplayReducer(gameplay: GameplayState, action: GameplayAction): GameplayState {
  const { session, feedback } = gameplay;
  if (action.type === 'feedback_elapsed') {
    return feedback === action.feedback ? { session } : gameplay;
  }
  if (!session || feedback) return gameplay;
  if (action.type === 'place_piece') {
    // Wynik obliczony przez placePiece dotyczy tylko stanu, z którego rozpoczęto umieszczanie puzzla.
    if (session !== action.previous) return gameplay;
    const revealedPieceId = action.next.revealedPieceIds[session.revealedPieces];
    return {
      session: action.next,
      feedback: revealedPieceId === undefined ? undefined : { kind: 'placement', revealedPieceId },
    };
  }
  if (session.questions[session.currentQuestionIndex] !== action.question) return gameplay;

  // submitAnswer przekazuje optionId do reguł gry, a zmiana liczby błędów określa informację zwrotną dla QuizPanel.
  const next = submitAnswer(session, action.optionId, gameConfig, () => action.randomValue);
  if (next === session) return gameplay;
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

function initializeGameplay(boardId: string): GameplayState {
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
  const [{ session, feedback }, dispatch] = useReducer(gameplayReducer, boardId, initializeGameplay);
  const totalPieces = session ? getTotalPieces(session.board) : 0;
  // Kolejność puzzli dla panelu losujemy przy rozpoczęciu próby, zanim GameScreen odfiltruje odsłonięte pola.
  const [trayPieceOrder] = useState(() =>
    shuffleItems(Array.from({ length: totalPieces }, (_, pieceId) => pieceId), Math.random),
  );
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

  const { saveState, retrySave } = useGameResultSave(session, isCurrentPlayer);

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
    retrySave,
  };
}
