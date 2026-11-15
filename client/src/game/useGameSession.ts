import { useEffect, useReducer, useRef, useState } from 'react';

import { contentCatalog } from '../content/catalog';
import { gameConfig } from '../config/gameConfig';
import type { GameAnswer, GameResult } from '../models/game';
import { saveSuccessfulGame } from '../progress/progressService';
import { createGameSession, getTotalPieces, submitAnswer, type GameSession } from './gameSession';
import { captureSessionState, isCurrentSessionState } from '../account/session';

type AnswerAction = { answer: GameAnswer; randomValue: number };
type SaveState =
  | { status: 'idle' | 'saving' | 'saved' | 'sync-pending' }
  | { status: 'error'; message: string };

function answerReducer(session: GameSession | null, action: AnswerAction): GameSession | null {
  return session ? submitAnswer(session, action.answer, gameConfig, () => action.randomValue) : null;
}

function initializeSession(boardId: string): GameSession | null {
  const board = contentCatalog.getBoardById(boardId);
  return board ? createGameSession(board, contentCatalog.getQuestionsByBoardId(boardId)) : null;
}

// The screen mounts one hook instance per board (keyed by boardId).
export function useGameSession(boardId: string) {
  const playerIdentity = useRef(captureSessionState()).current;
  const [session, dispatch] = useReducer(answerReducer, boardId, initializeSession);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const [saveAttempt, retry] = useReducer((attempt: number) => attempt + 1, 0);
  const saveOperation = useRef<{
    result: GameResult;
    attempt: number;
    promise: ReturnType<typeof saveSuccessfulGame>;
  } | null>(null);
  const result = session?.result;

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

  const question = session?.questions.length
    ? session.questions[session.currentQuestionIndex % session.questions.length]
    : undefined;

  return {
    board: session?.board,
    session,
    question,
    result,
    totalPieces: session ? getTotalPieces(session.board) : 0,
    maxErrors: gameConfig.maxErrors,
    saveState,
    answer: (answer: GameAnswer) => {
      if (session?.status === 'active') dispatch({ answer, randomValue: Math.random() });
    },
    retrySave: () => { if (saveState.status === 'error') retry(); },
  };
}
