import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { contentCatalog } from '../content/catalog';
import { answerFeedbackMs, gameConfig, puzzlePlacementFeedbackMs } from '../config/gameConfig';
import type { Question } from '../models/content';
import type { GameAnswer, GameResult } from '../models/game';
import { saveSuccessfulGame } from '../progress/progressService';
import { createGameSession, getTotalPieces, reduceGameSession, shuffleQuestions, submitAnswer, type GameSession } from './gameSession';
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
  | { status: 'idle' | 'saving' | 'saved' | 'sync-pending' }
  | { status: 'error'; message: string };

function attemptReducer(attempt: Attempt, action: AttemptAction): Attempt {
  const { session, feedback } = attempt;
  if (action.type === 'feedback_elapsed') {
    return feedback === action.feedback ? { session } : attempt;
  }
  if (!session || feedback) return attempt;
  if (action.type === 'place_piece') {
    if (session !== action.previous) return attempt;
    const revealedPieceId = action.next.revealedPieceIds[session.revealedPieces];
    return {
      session: action.next,
      feedback: revealedPieceId === undefined ? undefined : { kind: 'placement', revealedPieceId },
    };
  }
  if (session.questions[session.currentQuestionIndex] !== action.question) return attempt;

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
  const questions = shuffleQuestions(contentCatalog.getQuestionsByBoardId(boardId), Math.random);
  return { session: createGameSession(board, questions) };
}

// The screen mounts one hook instance per board (keyed by boardId).
export function useGameSession(boardId: string) {
  const playerIdentity = useRef(captureSessionState()).current;
  const [{ session, feedback }, dispatch] = useReducer(attemptReducer, boardId, initializeAttempt);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const [saveAttempt, retry] = useReducer((attempt: number) => attempt + 1, 0);
  const saveOperation = useRef<{
    result: GameResult;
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

  useEffect(() => {
    if (!result?.isSuccess || !isCurrentSessionState(playerIdentity)) return;
    const identity = playerIdentity;
    let active = true;
    setSaveState({ status: 'saving' });
    // Reuse the same operation when React repeats effect setup in Strict Mode.
    if (saveOperation.current?.result !== result || saveOperation.current.attempt !== saveAttempt) {
      saveOperation.current = { result, attempt: saveAttempt, promise: saveSuccessfulGame(result) };
    }
    void saveOperation.current.promise.then(
      outcome => {
        if (active && isCurrentSessionState(identity)) setSaveState({ status: outcome.syncStatus === 'pending' ? 'sync-pending' : 'saved' });
      },
      error => {
        if (active && isCurrentSessionState(identity)) setSaveState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Nie udało się zapisać postępu na urządzeniu.',
        });
      },
    );
    return () => { active = false; };
  }, [result, saveAttempt, playerIdentity]);

  const answerFeedback = feedback?.kind === 'answer' ? feedback : undefined;
  const question = answerFeedback?.question ?? session?.questions[session.currentQuestionIndex];

  return {
    board: session?.board,
    session,
    question,
    feedback,
    answerFeedback,
    result: isCurrentSessionState(playerIdentity) ? result : undefined,
    totalPieces: session ? getTotalPieces(session.board) : 0,
    maxErrors: gameConfig.maxErrors,
    saveState,
    answer: (optionId: GameAnswer) => {
      if (question && !feedback && session?.status === 'active' && isCurrentSessionState(playerIdentity)) {
        dispatch({ type: 'answer', question, optionId, randomValue: Math.random() });
      }
    },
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
