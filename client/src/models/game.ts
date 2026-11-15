export type GameConfig = {
  maxErrors: number;
  pointsPerCorrectAnswer: number;
  penaltyPerError: number;
  completionBonus: number;
};

export type GameStatus = 'active' | 'success' | 'failure';

export type MatchingAnswer = readonly MatchingAnswerPair[];

export type MatchingAnswerPair = {
  left: string;
  right: string;
};

/** Values accepted by the answer evaluator for each question type. */
export type GameAnswer = string | MatchingAnswer;

export type GameEvent =
  | { type: 'answer_submitted'; answer: GameAnswer }
  | { type: 'retry' };

export type GameResult = {
  boardId: string;
  score: number;
  revealedPieces: number;
  totalPieces: number;
  isSuccess: boolean;
  errors: number;
  penalty: number;
  completionBonus: number;
};
