export type QuestionType = 'single_choice' | 'true_false' | 'matching';

export type QuestionOption = {
  id: string;
  label: string;
};

export type MatchingPair = {
  left: string;
  right: string;
};

type QuestionBase = {
  id: string;
  boardId: string;
  text: string;
};

export type SingleChoiceQuestion = QuestionBase & {
  type: 'single_choice';
  options: readonly QuestionOption[];
  correctOptionId: string;
};

export type TrueFalseQuestion = QuestionBase & {
  type: 'true_false';
  options: readonly QuestionOption[];
  correctOptionId: 'true' | 'false';
};

export type MatchingQuestion = QuestionBase & {
  type: 'matching';
  pairs: readonly MatchingPair[];
};

export type Question = SingleChoiceQuestion | TrueFalseQuestion | MatchingQuestion;

export type Board = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  image: string;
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
