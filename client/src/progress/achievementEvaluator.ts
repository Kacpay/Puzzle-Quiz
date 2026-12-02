import type { Achievement, AchievementCondition } from '../models/content';
import type { CategoryProgress, PlayerStatistics } from './playerStatistics';

export type AchievementStatus = {
  achievement: Achievement;
  unlocked: boolean;
};

function isCategoryCompleted(category: CategoryProgress): boolean {
  return category.totalBoardsCount > 0 && category.completedBoardsCount === category.totalBoardsCount;
}

function isConditionMet(condition: AchievementCondition, statistics: PlayerStatistics): boolean {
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
  }
}

/** Ocenia wszystkie definicje na podstawie statystyk aktualnego katalogu, bez utrwalania odblokowań. */
export function evaluateAchievements(achievements: readonly Achievement[], statistics: PlayerStatistics): AchievementStatus[] {
  return achievements.map(achievement => ({
    achievement,
    unlocked: isConditionMet(achievement.condition, statistics),
  }));
}
