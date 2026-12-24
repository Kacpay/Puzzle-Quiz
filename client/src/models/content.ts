import type { ImageRequireSource } from 'react-native';

export type QuestionOption = {
  id: string;
  label: string;
};

export type Question = {
  id: string;
  boardId: string;
  text: string;
  type: 'single_choice';
  options: readonly QuestionOption[];
  correctOptionId: string;
  piecesToReveal: number;
};

export type Board = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  pieceImages?: readonly ImageRequireSource[];
  /** Indywidualne minimum liczby pytań zastępuje domyślne wymaganie potencjału odsłonięcia całej planszy. */
  minimumQuestionCount?: number;
  grid: {
    rows: number;
    columns: number;
  };
};

export type Category = {
  id: string;
  name: string;
  description: string;
  icon: string;
  tileImage?: ImageRequireSource;
};

export type Achievement = {
  id: string;
  name: string;
  description: string;
  condition: AchievementCondition;
};

export type AchievementCondition =
  | { type: 'completed_boards'; requiredCount: number }
  | { type: 'all_boards' }
  | { type: 'total_points'; requiredPoints: number }
  | { type: 'minimum_grid'; requiredSize: number }
  | { type: 'grid_formats'; requiredSizes: readonly number[] }
  | { type: 'completed_category'; categoryId: string }
  | { type: 'started_categories'; requiredCount: number }
  | { type: 'completed_categories'; requiredCount: number }
  | {
      type: 'completed_attempt';
      method?: 'manual' | 'quiz' | 'mixed' | 'balanced';
      errors?: number;
      remainingAttempts?: number;
    };
