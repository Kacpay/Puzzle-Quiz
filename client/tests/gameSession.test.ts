import { describe, expect, it } from 'vitest';

import { gameConfig } from '../src/config/gameConfig';
import {
  buildResultToSave,
  createGameSession,
  reduceGameSession,
  selectRandomUnrevealedPieces,
  shuffleItems,
  submitAnswer,
  type GameSession,
} from '../src/game/gameSession';
import type { Board, Question } from '../src/models/content';

const board: Board = {
  id: 'test-board',
  categoryId: 'test',
  name: 'Test board',
  description: 'A board used by isolated game-session tests.',
  grid: { rows: 4, columns: 4 },
};

const smallBoard: Board = { ...board, grid: { rows: 2, columns: 2 } };
const question = (id: string, piecesToReveal = 1): Question => ({
  id,
  boardId: board.id,
  text: `Question ${id}`,
  type: 'single_choice',
  piecesToReveal,
  options: [
    { id: 'correct', label: 'Correct' },
    { id: 'wrong', label: 'Incorrect' },
    { id: 'other', label: 'Another incorrect option' },
    ...(piecesToReveal >= 2 ? [{ id: 'fourth', label: 'Fourth option' }] : []),
    ...(piecesToReveal >= 3 ? [{ id: 'fifth', label: 'Fifth option' }] : []),
  ],
  correctOptionId: 'correct',
});

const availableIds = (session: GameSession) => session.availableQuestions.map(({ question }) => question.id);
const remainingIds = (session: GameSession) => session.remainingQuestions.map((question) => question.id);
const place = (session: GameSession, pieceId: number, fieldId = pieceId, config = gameConfig) =>
  reduceGameSession(session, { type: 'puzzle_placed', pieceId, fieldId }, config);

const questions = [question('one'), question('one-next'), question('two', 2), question('three', 3), question('two-next', 2)];
const newSession = () => createGameSession(board, questions, gameConfig);

describe('GameSession - question pool', () => {
  it('shuffles without losing, repeating or modifying questions', () => {
    const original = [...questions];
    const shuffled = shuffleItems(questions, () => 0);
    expect(shuffled).not.toEqual(original);
    expect(new Set(shuffled)).toEqual(new Set(original));
    expect(shuffled).toHaveLength(original.length);
    expect(questions).toEqual(original);
  });

  it('initially makes three questions with distinct rewards available', () => {
    const session = newSession();
    expect(availableIds(session)).toEqual(['one', 'two', 'three']);
    expect(remainingIds(session)).toEqual(['one-next', 'two-next']);
    expect(session.status).toBe('active');
  });

  it('fills remaining slots and respects a configurable question limit', () => {
    const expanded = createGameSession(board, questions, { ...gameConfig, maxAvailableQuestions: 4 });
    expect(availableIds(expanded)).toEqual(['one', 'two', 'three', 'one-next']);
    expect(remainingIds(expanded)).toEqual(['two-next']);
    const limited = createGameSession(board, questions, { ...gameConfig, maxAvailableQuestions: 2 });
    expect(availableIds(limited)).toEqual(['one', 'two']);
    const short = createGameSession(board, [question('only')], gameConfig);
    expect(availableIds(short)).toEqual(['only']);
    expect(short.remainingQuestions).toEqual([]);
  });

  it('replaces the answered question in the same slot, preferring the same reward', () => {
    const initial = newSession();
    const answered = submitAnswer(initial, 'two', 'correct', gameConfig, () => 0);
    expect(availableIds(answered)).toEqual(['one', 'two-next', 'three']);
    expect(remainingIds(answered)).toEqual(['one-next']);
    expect(submitAnswer(answered, 'two', 'correct', gameConfig)).toBe(answered);
    expect(availableIds(initial)).toEqual(['one', 'two', 'three']);
  });

  it('falls back to a different reward when no matching replacement remains', () => {
    const answered = submitAnswer(newSession(), 'three', 'correct', gameConfig, () => 0);
    expect(availableIds(answered)).toEqual(['one', 'two', 'one-next']);
    expect(remainingIds(answered)).toEqual(['two-next']);
  });

  it('keeps the question and its availability order after a wrong answer', () => {
    const initial = newSession();
    const wrong = submitAnswer(initial, 'two', 'wrong', gameConfig);
    expect(wrong.availableQuestions).toEqual(initial.availableQuestions);
    expect(wrong.remainingQuestions).toEqual(initial.remainingQuestions);
    expect(wrong).toMatchObject({ errors: 1, score: -150, correctAnswers: 0, quizRevealedPieces: 0 });
    const retried = submitAnswer(wrong, 'two', 'correct', gameConfig, () => 0);
    expect(retried).toMatchObject({ errors: 1, score: 50, correctAnswers: 1, quizRevealedPieces: 2 });
  });

  it('ignores answers to unavailable questions or nonexistent options', () => {
    const session = newSession();
    expect(submitAnswer(session, 'one-next', 'correct', gameConfig)).toBe(session);
    expect(submitAnswer(session, 'one', 'unknown', gameConfig)).toBe(session);
  });

  it('replaces the longest available question rather than the first list slot after manual placement', () => {
    const answered = submitAnswer(newSession(), 'one', 'correct', gameConfig, () => 0);
    expect(availableIds(answered)).toEqual(['one-next', 'two', 'three']);
    const placed = place(answered, 1);
    expect(availableIds(placed)).toEqual(['one-next', 'two-next', 'three']);
    expect(remainingIds(placed)).toEqual(['two']);
    expect(placed.correctAnswers).toBe(1);
    expect(placed.quizRevealedPieces).toBe(1);
  });

  it('returns a manually exchanged question to the end of the remaining pool', () => {
    const placed = place(newSession(), 0);
    expect(availableIds(placed)).toEqual(['one-next', 'two', 'three']);
    expect(remainingIds(placed)).toEqual(['two-next', 'one']);
    const again = place(placed, 1);
    expect(availableIds(again)).toEqual(['one-next', 'two-next', 'three']);
    expect(remainingIds(again)).toEqual(['one', 'two']);
  });

  it('preserves all unresolved questions after twelve manual placements on a 4x4 board', () => {
    const pool = Array.from({ length: 12 }, (_, index) => question(`q-${index}`, index < 8 ? 1 : 2));
    let state = createGameSession(board, pool, gameConfig);
    for (let pieceId = 0; pieceId < 12; pieceId += 1) {
      state = place(state, pieceId);
      expect(state.availableQuestions).toHaveLength(3);
      const unresolved = [...availableIds(state), ...remainingIds(state)];
      expect(unresolved).toHaveLength(12);
      expect(new Set(unresolved)).toEqual(new Set(pool.map(({ id }) => id)));
    }
    expect(state).toMatchObject({ status: 'active', revealedPieces: 12, correctAnswers: 0, score: 1200 });
  });

  it('keeps available questions after manual placement if there is no replacement', () => {
    const initial = createGameSession(board, [question('one'), question('two', 2)], gameConfig);
    const placed = place(initial, 0);
    expect(placed.availableQuestions).toEqual(initial.availableQuestions);
    expect(placed.remainingQuestions).toEqual([]);
  });

  it('gradually removes solved questions when the pool runs out and allows manual completion', () => {
    const initial = createGameSession(smallBoard, [question('one'), question('two', 2)], gameConfig);
    const first = submitAnswer(initial, 'one', 'correct', gameConfig, () => 0);
    expect(availableIds(first)).toEqual(['two']);
    const exhausted = submitAnswer(first, 'two', 'correct', gameConfig, () => 0);
    expect(exhausted.status).toBe('active');
    expect(exhausted.availableQuestions).toEqual([]);
    expect(exhausted.remainingQuestions).toEqual([]);
    expect(submitAnswer(exhausted, 'one', 'correct', gameConfig)).toBe(exhausted);
    const completed = place(exhausted, 3);
    expect(completed).toMatchObject({ status: 'success', revealedPieces: 4, score: 650 });
  });
});

describe('GameSession - revealing pieces and scoring', () => {
  it('uses the supplied random source to choose distinct unfinished fields', () => {
    expect(selectRandomUnrevealedPieces(6, [0, 2], 2, () => 0)).toEqual([1, 3]);
    expect(selectRandomUnrevealedPieces(6, [0, 2], 2, () => 0.99)).toEqual([5, 4]);
    expect(selectRandomUnrevealedPieces(4, [0, 2], 5, () => 0)).toEqual([1, 3]);
    expect(selectRandomUnrevealedPieces(2, [0, 1], 3, () => 0.5)).toEqual([]);
  });

  it('reveals several different fields, scores each field and counts only one correct answer', () => {
    const placed = place(newSession(), 0);
    const answered = submitAnswer(placed, 'three', 'correct', gameConfig, () => 0);
    expect(answered.revealedPieceIds).toEqual([0, 1, 2, 3]);
    expect(answered).toMatchObject({ score: 400, revealedPieces: 4, correctAnswers: 1, quizRevealedPieces: 3 });
  });

  it('supports rewards greater than three and scores only the fields actually revealed', () => {
    const config = { ...gameConfig, pointsPerCorrectAnswer: 75 };
    const initial = createGameSession(smallBoard, [question('all', 4)], config);
    const placed = place(initial, 0, 0, config);
    const completed = submitAnswer(placed, 'all', 'correct', config, () => 0);
    expect(completed.revealedPieceIds).toEqual([0, 1, 2, 3]);
    expect(completed).toMatchObject({ status: 'success', correctAnswers: 1, quizRevealedPieces: 3, score: 575 });
    expect(completed.result).toMatchObject({ boardId: board.id, score: 575, isSuccess: true, totalPieces: 4, penalty: 0 });
    expect(submitAnswer(completed, 'all', 'correct', config)).toBe(completed);
  });

  it('awards the same points for manual, quiz and mixed completion without errors', () => {
    const initial = createGameSession(smallBoard, [question('two', 2), question('other-two', 2)], gameConfig);
    const manual = [0, 1, 2, 3].reduce((state, id) => place(state, id), initial);
    const first = submitAnswer(initial, 'two', 'correct', gameConfig, () => 0);
    const quiz = submitAnswer(first, 'other-two', 'correct', gameConfig, () => 0);
    const mixed = place(place(first, 2), 3);
    for (const completed of [manual, quiz, mixed]) {
      expect(completed).toMatchObject({ status: 'success', score: 650, revealedPieces: 4, errors: 0 });
    }
    expect(manual.quizRevealedPieces).toBe(0);
    expect(quiz.quizRevealedPieces).toBe(4);
    expect(mixed.quizRevealedPieces).toBe(2);
  });

  it('applies both penalties to a shared error limit and ends the game at three errors', () => {
    const first = submitAnswer(newSession(), 'one', 'wrong', gameConfig);
    const second = place(first, 0, 1);
    expect(first).toMatchObject({ status: 'active', errors: 1, score: -150, penalty: 150 });
    expect(second).toMatchObject({ status: 'active', errors: 2, score: -300, penalty: 300 });
    expect(second.availableQuestions).toEqual(first.availableQuestions);
    const failed = submitAnswer(second, 'two', 'wrong', gameConfig);
    expect(failed).toMatchObject({ status: 'failure', errors: 3, penalty: 450, score: -450, revealedPieces: 0 });
    expect(failed.result).toMatchObject({ isSuccess: false, errors: 3, penalty: 450, score: -450 });
    expect(place(failed, 0)).toBe(failed);
    expect(submitAnswer(failed, 'two', 'correct', gameConfig)).toBe(failed);
  });

  it('ignores invalid placements and does not penalize occupied fields or already revealed pieces', () => {
    const placed = place(newSession(), 0);
    expect(place(placed, 1, 0)).toBe(placed);
    expect(place(placed, 0, 1)).toBe(placed);
    expect(place(placed, 1, -1)).toBe(placed);
    expect(place(placed, 16, 1)).toBe(placed);
  });

  it('preserves early penalties through completion and adds the completion bonus exactly once', () => {
    const initial = createGameSession(smallBoard, [question('all', 4)], gameConfig);
    const wrong = submitAnswer(initial, 'all', 'wrong', gameConfig);
    expect(wrong.score).toBe(-150);
    const placed = place(wrong, 0);
    expect(placed.score).toBe(-50);
    const completed = submitAnswer(placed, 'all', 'correct', gameConfig, () => 0);
    expect(completed).toMatchObject({ status: 'success', score: 500, penalty: 150, errors: 1 });
    expect(completed.result?.score).toBe(500);
    expect(place(completed, 0)).toBe(completed);
    expect(submitAnswer(completed, 'all', 'correct', gameConfig)).toBe(completed);
  });

  it('clamps a negative final score only upon successful completion', () => {
    const config = { ...gameConfig, maxErrors: 6 };
    let state = createGameSession(smallBoard, [question('all', 4)], config);
    for (let index = 0; index < 5; index += 1) {
      state = submitAnswer(state, 'all', 'wrong', config);
    }
    expect(state).toMatchObject({ status: 'active', score: -750, penalty: 750 });
    const completed = submitAnswer(state, 'all', 'correct', config, () => 0);
    expect(completed).toMatchObject({ status: 'success', score: 0, penalty: 750, errors: 5 });
    expect(completed.result?.score).toBe(0);
  });

  it('builds a result for storage with the supplied attempt identity and independent counters', () => {
    const config = { ...gameConfig, maxErrors: 5 };
    const initial = createGameSession(smallBoard, [question('three', 3)], config);
    const afterError = submitAnswer(initial, 'three', 'wrong', config);
    const afterQuiz = submitAnswer(afterError, 'three', 'correct', config, () => 0);
    const completed = place(afterQuiz, 3, 3, config);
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
        quizRevealedPieces: 3,
        totalPieces: 4,
        maxErrors: 5,
      },
    });
    expect(result.attempt).toBeUndefined();
  });
});
