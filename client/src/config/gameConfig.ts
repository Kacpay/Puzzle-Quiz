import type { GameConfig } from '../models/game';

export const gameConfig: GameConfig = {
  maxErrors: 3,
  pointsPerCorrectAnswer: 100,
  penaltyPerError: 25,
  completionBonus: 250,
};
