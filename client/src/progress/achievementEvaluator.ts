import type { Achievement, AchievementCondition } from '../models/content';
import type { GameAttempt } from '../models/progress';
import type { CategoryProgress, PlayerStatistics } from './playerStatistics';

export type AchievementStatus = {
  achievement: Achievement;
  unlocked: boolean;
};

function isCategoryCompleted(category: CategoryProgress): boolean {
  return category.totalBoardsCount > 0 && category.completedBoardsCount === category.totalBoardsCount;
}

function matchesAttempt(condition: Extract<AchievementCondition, { type: 'completed_attempt' }>, attempt: GameAttempt): boolean {
  const quiz = attempt.quizRevealedPieces;
  const manual = attempt.totalPieces - quiz;
  if (condition.errors !== undefined && attempt.errors !== condition.errors) return false;
  if (condition.remainingAttempts !== undefined && attempt.maxErrors - attempt.errors !== condition.remainingAttempts) return false;
  switch (condition.method) {
    case 'manual': return quiz === 0;
    case 'quiz': return manual === 0;
    case 'mixed': return quiz > 0 && manual > 0;
    case 'balanced': return quiz === manual;
    default: return true;
  }
}

function isConditionMet(condition: AchievementCondition, statistics: PlayerStatistics, attempts: readonly GameAttempt[]): boolean {
  switch (condition.type) {
    case 'completed_boards':
      return statistics.completedBoardsCount >= condition.requiredCount;
    case 'all_boards':
      return statistics.totalBoardsCount > 0 && statistics.completedBoardsCount === statistics.totalBoardsCount;
    case 'total_points':
      return statistics.totalPoints >= condition.requiredPoints;
    case 'minimum_grid':
      return statistics.completedGrids.some(({ rows, columns }) =>
        rows >= condition.requiredSize && columns >= condition.requiredSize);
    case 'grid_formats':
      return condition.requiredSizes.every(size =>
        statistics.completedGrids.some(({ rows, columns }) => rows === size && columns === size));
    case 'completed_category':
      return statistics.categoryProgress.some(category =>
        category.categoryId === condition.categoryId && isCategoryCompleted(category));
    case 'started_categories':
      return statistics.categoryProgress.filter(category => category.completedBoardsCount > 0).length >= condition.requiredCount;
    case 'completed_categories':
      return statistics.categoryProgress.filter(isCategoryCompleted).length >= condition.requiredCount;
    case 'completed_attempt':
      // Wszystkie warunki osiągnięcia muszą zostać spełnione w tej samej rozgrywce.
      return attempts.some(attempt => matchesAttempt(condition, attempt));
  }
}

/** Ocenia wszystkie definicje na podstawie statystyk aktualnego katalogu, bez utrwalania odblokowań. */
export function evaluateAchievements(achievements: readonly Achievement[], statistics: PlayerStatistics,
  attempts: readonly GameAttempt[] = []): AchievementStatus[] {
  return achievements.map(achievement => ({
    achievement,
    unlocked: isConditionMet(achievement.condition, statistics, attempts),
  }));
}
