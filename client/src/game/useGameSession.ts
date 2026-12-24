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
  questionId: string;
  optionId: GameAnswer;
  correct: boolean;
  revealedPieceIds: readonly number[];
  previousQuestions: readonly Question[];
  replacementQuestionId?: string;
};

type Feedback = AnswerFeedback | { kind: 'placement'; revealedPieceIds: readonly number[] };
type GameplayState = { session: GameSession | null; expandedQuestionId?: string; feedback?: Feedback };
type GameplayAction =
  | { type: 'toggle_question'; questionId: string }
  | { type: 'answer'; questionId: string; optionId: GameAnswer; randomValues: readonly number[] }
  | { type: 'place_piece'; previous: GameSession; next: GameSession }
  | { type: 'feedback_elapsed'; feedback: Feedback };

function gameplayReducer(gameplay: GameplayState, action: GameplayAction): GameplayState {
  const { session, feedback, expandedQuestionId } = gameplay;
  if (action.type === 'feedback_elapsed') {
    if (feedback !== action.feedback) return gameplay;
    return {
      session,
      expandedQuestionId: feedback.kind === 'answer' && feedback.correct
        ? feedback.replacementQuestionId
        : expandedQuestionId,
    };
  }
  if (!session || feedback || session.status !== 'active') return gameplay;
  if (action.type === 'toggle_question') {
    if (!session.availableQuestions.some(({ question }) => question.id === action.questionId)) return gameplay;
    return { ...gameplay, expandedQuestionId: expandedQuestionId === action.questionId ? undefined : action.questionId };
  }
  if (action.type === 'place_piece') {
    // Wynik obliczony przez placePiece dotyczy tylko stanu, z którego rozpoczęto umieszczanie puzzla.
    if (session !== action.previous) return gameplay;
    const revealedPieceIds = action.next.revealedPieceIds.slice(session.revealedPieces);
    return {
      session: action.next,
      expandedQuestionId: action.next.availableQuestions.some(({ question }) => question.id === expandedQuestionId)
        ? expandedQuestionId : undefined,
      feedback: revealedPieceIds.length === 0 ? undefined : { kind: 'placement', revealedPieceIds },
    };
  }
  if (expandedQuestionId !== action.questionId) return gameplay;
  const questionIndex = session.availableQuestions.findIndex(({ question }) => question.id === action.questionId);
  if (questionIndex === -1) return gameplay;

  // submitAnswer przekazuje optionId do reguł gry, a zmiana liczby błędów określa informację zwrotną dla QuizPanel.
  let randomIndex = 0;
  const next = submitAnswer(session, action.questionId, action.optionId, gameConfig, () => action.randomValues[randomIndex++]);
  if (next === session) return gameplay;
  // Skrócenie puli oznacza, że w miejscu rozwiązanego pytania pojawiło się nowe, a nie przesunięte z listy.
  const replacementQuestionId = next.remainingQuestions.length < session.remainingQuestions.length
    ? next.availableQuestions[questionIndex]?.question.id : undefined;
  return {
    session: next,
    expandedQuestionId,
    feedback: {
      kind: 'answer',
      questionId: action.questionId,
      optionId: action.optionId,
      correct: next.errors === session.errors,
      revealedPieceIds: next.revealedPieceIds.slice(session.revealedPieces),
      previousQuestions: session.availableQuestions.map(({ question }) => question),
      replacementQuestionId,
    },
  };
}

function initializeGameplay(boardId: string): GameplayState {
  const board = contentCatalog.getBoardById(boardId);
  if (!board) return { session: null };
  const questions = shuffleItems(contentCatalog.getQuestionsByBoardId(boardId), Math.random);
  return { session: createGameSession(board, questions, gameConfig) };
}

/**
 * Wiąże próbę z planszą i tożsamością gracza z chwili montowania.
 * Po wygranej zapisuje postęp lokalnie i udostępnia GameScreen stan tego zapisu.
 */
export function useGameSession(boardId: string) {
  const playerIdentity = useRef(captureSessionState()).current;
  const isCurrentPlayer = useCallback(() => isCurrentSessionState(playerIdentity), [playerIdentity]);
  const [{ session, feedback, expandedQuestionId }, dispatch] = useReducer(gameplayReducer, boardId, initializeGameplay);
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
  // QuizPanel zachowuje całą poprzednią listę, dopóki widoczne jest oznaczenie odpowiedzi.
  const questions = answerFeedback?.previousQuestions ?? session?.availableQuestions.map(({ question }) => question) ?? [];

  return {
    board: session?.board,
    session,
    questions,
    expandedQuestionId,
    feedback,
    answerFeedback,
    result: isCurrentPlayer() ? result : undefined,
    isCurrentPlayer,
    totalPieces,
    trayPieceOrder,
    maxErrors: gameConfig.maxErrors,
    saveState,
    toggleQuestion: (questionId: string) => {
      if (!feedback && session?.status === 'active' && isCurrentSessionState(playerIdentity)) {
        dispatch({ type: 'toggle_question', questionId });
      }
    },
    answer: (questionId: string, optionId: GameAnswer) => {
      if (!feedback && session?.status === 'active' && isCurrentSessionState(playerIdentity)) {
        // Losowość przygotowujemy przed dispatch, aby ponowne wywołanie reducera dało identyczny wybór pól.
        const randomValues = Array.from({ length: totalPieces - session.revealedPieces }, () => Math.random());
        dispatch({ type: 'answer', questionId, optionId, randomValues });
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
