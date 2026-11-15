import type { Achievement } from '../models/content';

export const achievements: Achievement[] = [
  {
    id: 'first-board',
    name: 'Pierwszy krok',
    description: 'Ukończ swoją pierwszą planszę.',
    condition: {
      type: 'completed_boards',
      requiredCount: 1,
    },
  },
];
