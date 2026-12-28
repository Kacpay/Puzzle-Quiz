import type { GameConfig } from '../models/game';

export const gameConfig: GameConfig = {
  maxAvailableQuestions: 3,
  maxErrors: 3,
  // Stawka za jedno pole rzeczywiście odsłonięte przez poprawną odpowiedź.
  pointsPerCorrectAnswer: 100,
  penaltyPerError: 150,
  pointsPerPlacedPiece: 100,
  penaltyPerWrongPlacement: 150,
  completionBonus: 250,
};

export const answerFeedbackMs = 800;
export const puzzlePlacementFeedbackMs = 320;
export const successBoardCenter = 0.42;
export const successTransitionMs = 420;
export const successPresentationMs = 4000;
