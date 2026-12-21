import { describe, expect, it } from 'vitest';

import { gameConfig } from '../src/config/gameConfig';
import {
  buildResultToSave,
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
    const state = submitAnswer(first, 'correct-2', gameConfig, () => 0.99);

    expect(state.status).toBe('success');
    expect(state.revealedPieceIds).toEqual([0, 1]);
    expect(state.revealedPieces).toBe(2);
    expect(state.score).toBe(450);
    expect(state.result).toMatchObject({
      boardId: board.id,
      isSuccess: true,
      totalPieces: 2,
      penalty: 0,
    });
  });

  it('builds a result for storage with the supplied attempt identity and game statistics', () => {
    const config = { ...gameConfig, maxErrors: 5 };
    const afterError = submitAnswer(newSession(), 'wrong', config);
    const afterQuiz = submitAnswer(afterError, 'correct-1', config, () => 0);
    const completed = reduceGameSession(afterQuiz, { type: 'puzzle_placed', pieceId: 1, fieldId: 1 }, config);
    const result = completed.result;
    if (!result) throw new Error('Expected a completed game result.');

    const attemptId = '123e4567-e89b-42d3-a456-426614174000';
    const finishedAt = '2026-12-21T00:00:00.000Z';
    expect(buildResultToSave(result, completed, config, attemptId, finishedAt)).toEqual({
      ...result,
      attempt: {
        id: attemptId,
        boardId: board.id,
        finishedAt,
        correctAnswers: 1,
        errors: 1,
        quizRevealedPieces: 1,
        totalPieces: 2,
        maxErrors: 5,
      },
    });
    expect(result.attempt).toBeUndefined();
  });

  it('ends the game at the error limit without a points penalty', () => {
    let state = newSession();
    for (let attempt = 0; attempt < gameConfig.maxErrors; attempt += 1) {
      state = submitAnswer(state, 'wrong', gameConfig);
    }

    expect(state.status).toBe('failure');
    expect(state.score).toBe(0);
    expect(state.revealedPieces).toBe(0);
    expect(state.result).toMatchObject({
      isSuccess: false,
      errors: 3,
      penalty: 0,
    });
  });

  it('keeps earned points and consumes one attempt after a wrong quiz answer', () => {
    const first = submitAnswer(newSession(), 'correct-1', gameConfig, () => 0);
    const state = submitAnswer(first, 'wrong', gameConfig);

    expect(state.score).toBe(100);
    expect(state.errors).toBe(1);
    expect(state.revealedPieces).toBe(1);
  });

  it('allows manual completion after the quiz pool is exhausted', () => {
    const initial = createGameSession(board, questions.slice(0, 1));
    const afterQuiz = submitAnswer(initial, 'correct-1', gameConfig, () => 0);
    expect(afterQuiz.status).toBe('active');
    expect(afterQuiz.questions[afterQuiz.currentQuestionIndex]).toBeUndefined();
    expect(submitAnswer(afterQuiz, 'correct-1', gameConfig)).toBe(afterQuiz);
    const completed = reduceGameSession(afterQuiz, { type: 'puzzle_placed', pieceId: 1, fieldId: 1 }, gameConfig);
    expect(completed.status).toBe('success');
    expect(completed.revealedPieces).toBe(2);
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
