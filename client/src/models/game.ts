export type GameConfig = {
  maxErrors: number;
  pointsPerCorrectAnswer: number;
  penaltyPerError: number;
  pointsPerPlacedPiece: number;
  penaltyPerWrongPlacement: number;
  completionBonus: number;
};

export type GameStatus = 'active' | 'success' | 'failure';

/** Identifier of the selected option. */
export type GameAnswer = string;

export type GameEvent =
  | { type: 'answer_submitted'; answer: GameAnswer }
  | { type: 'puzzle_placed'; pieceId: number; fieldId: number }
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
