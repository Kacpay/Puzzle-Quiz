import { describe, expect, it } from 'vitest';

import { gameConfig } from '../src/config/gameConfig';
import {
  createGameSession,
  reduceGameSession,
  selectRandomUnrevealedPiece,
  submitAnswer,
} from '../src/game/gameSession';
import type { Board, Question } from '../src/models/content';

const board: Board = {
  id: 'test-board',
  categoryId: 'test',
  name: 'Test board',
  description: 'A board used by isolated game-session tests.',
  image: 'test',
  grid: { rows: 1, columns: 2 },
};

const questions: readonly Question[] = [
  {
    id: 'question-1',
    boardId: board.id,
    text: 'First question',
    type: 'single_choice',
    options: [
      { id: 'correct-1', label: 'Correct' },
      { id: 'wrong', label: 'Incorrect' },
      { id: 'other', label: 'Another incorrect option' },
    ],
    correctOptionId: 'correct-1',
  },
  {
    id: 'question-2',
    boardId: board.id,
    text: 'Second question',
    type: 'single_choice',
    options: [
      { id: 'correct-2', label: 'Correct' },
      { id: 'wrong', label: 'Incorrect' },
      { id: 'other', label: 'Another incorrect option' },
    ],
    correctOptionId: 'correct-2',
  },
];

const newSession = () => createGameSession(board, questions);

describe('GameSession', () => {
  it('completes the board and includes the completion bonus in the score', () => {
    const first = submitAnswer(newSession(), 'correct-1', gameConfig, () => 0);
    const result = submitAnswer(first, 'correct-2', gameConfig, () => 0.99);

    expect(result.status).toBe('success');
    expect(result.revealedPieceIds).toEqual([0, 1]);
    expect(result.revealedPieces).toBe(2);
    expect(result.score).toBe(450);
    expect(result.result).toMatchObject({
      boardId: board.id,
      isSuccess: true,
      totalPieces: 2,
      completionBonus: 250,
      penalty: 0,
    });
  });

  it('retries a failed game with a fresh session', () => {
    let failed = newSession();
    for (let attempt = 0; attempt < gameConfig.maxErrors; attempt += 1) {
      failed = submitAnswer(failed, 'wrong', gameConfig);
    }

    expect(failed.status).toBe('failure');
    const retried = reduceGameSession(failed, { type: 'retry' }, gameConfig, () => 0.99);

    expect(retried).toEqual(newSession());
    expect(retried.status).toBe('active');
  });

  it('ends the game at the error limit and records the penalty', () => {
    let state = newSession();
    for (let attempt = 0; attempt < gameConfig.maxErrors; attempt += 1) {
      state = submitAnswer(state, 'wrong', gameConfig);
    }

    expect(state.status).toBe('failure');
    expect(state.score).toBe(0);
    expect(state.result).toMatchObject({
      isSuccess: false,
      errors: 3,
      penalty: 75,
      completionBonus: 0,
      revealedPieces: 0,
    });
  });

  it('subtracts an error penalty without allowing the score below zero', () => {
    const state = submitAnswer(newSession(), 'wrong', gameConfig);
    const recovered = submitAnswer(state, 'correct-1', gameConfig, () => 0);

    expect(state.score).toBe(0);
    expect(recovered.score).toBe(100);
    expect(recovered.errors).toBe(1);
    expect(recovered.revealedPieces).toBe(1);
  });

  it('reveals an unrevealed piece using the supplied random source', () => {
    expect(selectRandomUnrevealedPiece(4, [0, 2], () => 0)).toBe(1);
    expect(selectRandomUnrevealedPiece(4, [0, 2], () => 0.99)).toBe(3);
    expect(selectRandomUnrevealedPiece(2, [0, 1], () => 0.5)).toBeNull();
  });

  it('does not change a terminal game except when retrying failure', () => {
    const success = submitAnswer(
      submitAnswer(newSession(), 'correct-1', gameConfig, () => 0),
      'correct-2',
      gameConfig,
      () => 0.99,
    );
    const afterSuccess = submitAnswer(success, 'wrong', gameConfig);
    const failure = submitAnswer(
      submitAnswer(
        submitAnswer(newSession(), 'wrong', gameConfig),
        'wrong',
        gameConfig,
      ),
      'wrong',
      gameConfig,
    );
    const afterFailure = submitAnswer(failure, 'correct-1', gameConfig);

    expect(afterSuccess).toEqual(success);
    expect(afterFailure).toEqual(failure);
  });
});
