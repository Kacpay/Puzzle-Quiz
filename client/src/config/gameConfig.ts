import type { GameConfig } from '../models/game';

export const gameConfig: GameConfig = {
  maxErrors: 3,
  pointsPerCorrectAnswer: 100,
  penaltyPerError: 25,
  pointsPerPlacedPiece: 100,
  penaltyPerWrongPlacement: 0,
  completionBonus: 250,
};

export const answerFeedbackMs = 800;
export const puzzlePlacementFeedbackMs = 320;
export const successPresentationMs = 4000;
