import { useCallback, useReducer, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { uuid } from 'expo-modules-core';

import { gameConfig } from '../config/gameConfig';
import type { GameResult } from '../models/game';
import { saveSuccessfulGame } from '../progress/progressService';
import { buildResultToSave, type GameSession } from './gameSession';

type SaveState =
  | { status: 'idle' | 'saving' | 'saved' }
  | { status: 'error'; message: string };

/**
 * Zapisuje ukończoną rozgrywkę bieżącego gracza i udostępnia stan zapisu oraz jego ponowienie.
 * Ponowienia zachowują identyfikator i metadane rozgrywki, a spóźnione odpowiedzi nie aktualizują stanu po opuszczeniu ekranu lub zmianie gracza.
 */
export function useGameResultSave(session: GameSession | null, isCurrentPlayer: () => boolean) {
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const [saveRetryCount, retry] = useReducer((retryCount: number) => retryCount + 1, 0);
  const saveOperation = useRef<{
    result: GameResult;
    resultToSave: GameResult;
    retryCount: number;
    promise: ReturnType<typeof saveSuccessfulGame>;
  } | null>(null);
  const result = session?.result;

  useFocusEffect(useCallback(() => {
    if (!result?.isSuccess || !session || !isCurrentPlayer()) return;
    let active = true;
    setSaveState({ status: 'saving' });
    // Ponawiane uruchomienie efektu w Strict Mode korzysta z tej samej operacji zapisu.
    if (saveOperation.current?.result !== result || saveOperation.current.retryCount !== saveRetryCount) {
      // Ponowienie zapisu zachowuje identyfikator i metadane tej samej ukończonej rozgrywki.
      const resultToSave = saveOperation.current?.result === result
        ? saveOperation.current.resultToSave
        : buildResultToSave(result, session, gameConfig, uuid.v4(), new Date().toISOString());
      saveOperation.current = {
        result,
        resultToSave,
        retryCount: saveRetryCount,
        // GameScreen może przejść do wyniku po zapisie lokalnym, podczas gdy synchronizacja trwa dalej.
        promise: saveSuccessfulGame(resultToSave),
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
  }, [result, session, saveRetryCount, isCurrentPlayer]));

  return {
    saveState,
    retrySave: () => {
      if (saveState.status === 'error' && isCurrentPlayer()) retry();
    },
  };
}
