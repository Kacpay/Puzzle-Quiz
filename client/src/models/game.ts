import type { GameAttempt } from './progress';

export type GameConfig = {
  maxAvailableQuestions: number;
  maxErrors: number;
  pointsPerCorrectAnswer: number;
  penaltyPerError: number;
  pointsPerPlacedPiece: number;
  penaltyPerWrongPlacement: number;
  completionBonus: number;
};

export type GameStatus = 'active' | 'success' | 'failure';

export type GameAnswer = string;

export type GameEvent =
  | { type: 'answer_submitted'; questionId: string; answer: GameAnswer }
  | { type: 'puzzle_placed'; pieceId: number; fieldId: number };

export type GameResult = {
  attempt?: GameAttempt;
  boardId: string;
  score: number;
  totalPieces: number;
  isSuccess: boolean;
  errors: number;
  penalty: number;
};
