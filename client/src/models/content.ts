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
  options: readonly [QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: string;
};

export type Board = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  image: string;
  pieceImages?: readonly ImageRequireSource[];
  /** Niższy próg niż liczba pól dopuszcza plansze wymagające ręcznego układania. */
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
  condition: {
    type: 'completed_boards';
    requiredCount: number;
  };
};
