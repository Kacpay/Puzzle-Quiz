import type { GameConfig } from '../models/game';

export const gameConfig: GameConfig = {
  maxAvailableQuestions: 3,
  maxErrors: 3,
  pointsPerCorrectAnswer: 100,
  penaltyPerError: 0,
  pointsPerPlacedPiece: 100,
  penaltyPerWrongPlacement: 0,
  completionBonus: 250,
};

export const answerFeedbackMs = 800;
export const puzzlePlacementFeedbackMs = 320;
export const successBoardCenter = 0.42;
export const successTransitionMs = 420;
export const successPresentationMs = 4000;
