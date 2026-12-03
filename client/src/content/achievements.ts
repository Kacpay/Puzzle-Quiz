import type { Achievement, AchievementCondition } from '../models/content';

const romanNumerals = ['I', 'II', 'III', 'IV', 'V'] as const;

function series(
  id: string,
  name: string,
  thresholds: readonly number[],
  describe: (threshold: number) => string,
  condition: (threshold: number) => AchievementCondition,
): Achievement[] {
  return thresholds.map((threshold, index) => ({
    id: `${id}-${index + 1}`,
    name: `${name} ${romanNumerals[index]}`,
    description: describe(threshold),
    condition: condition(threshold),
  }));
}

// Definicje obejmują także kategorie, które nie mają jeszcze plansz w katalogu.
const thematicAchievements: Achievement[] = [
  { id: 'world-atlas', name: 'Atlas świata', description: 'Ukończ wszystkie plansze Geografii.', condition: { type: 'completed_category', categoryId: 'geography' } },
  { id: 'nature-secrets', name: 'Sekrety natury', description: 'Ukończ wszystkie plansze Przyrody.', condition: { type: 'completed_category', categoryId: 'nature' } },
  { id: 'space-journey', name: 'Podróż przez kosmos', description: 'Ukończ wszystkie plansze Astronomii.', condition: { type: 'completed_category', categoryId: 'science' } },
  { id: 'pages-of-history', name: 'Karty dziejów', description: 'Ukończ wszystkie plansze Historii.', condition: { type: 'completed_category', categoryId: 'history' } },
  { id: 'masterpiece-gallery', name: 'Galeria arcydzieł', description: 'Ukończ wszystkie plansze Sztuki.', condition: { type: 'completed_category', categoryId: 'art' } },
  { id: 'human-heritage', name: 'Dziedzictwo ludzkości', description: 'Ukończ wszystkie plansze Kultury.', condition: { type: 'completed_category', categoryId: 'culture' } },
  { id: 'world-of-inventions', name: 'Świat wynalazków', description: 'Ukończ wszystkie plansze Techniki.', condition: { type: 'completed_category', categoryId: 'technology' } },
];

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
  ...series('explorer', 'Odkrywca', [5, 10, 25, 50, 100],
    count => `Ukończ ${count} różnych plansz.`,
    requiredCount => ({ type: 'completed_boards', requiredCount })),
  {
    id: 'great-explorer',
    name: 'Wielki odkrywca',
    description: 'Ukończ wszystkie plansze aktualnego katalogu.',
    condition: { type: 'all_boards' },
  },
  ...series('points-collector', 'Kolekcjoner punktów', [5000, 15000, 30000, 60000, 100000],
    points => `Zdobądź łącznie ${points.toLocaleString('pl-PL')} punktów.`,
    requiredPoints => ({ type: 'total_points', requiredPoints })),
  ...series('puzzle-master', 'Mistrz układanek', [4, 6, 8, 10],
    size => `Ukończ planszę o siatce co najmniej ${size} × ${size}.`,
    requiredSize => ({ type: 'minimum_grid', requiredSize })),
  {
    id: 'all-formats-master',
    name: 'Mistrz wszystkich formatów',
    description: 'Ukończ po jednej planszy 4 × 4, 6 × 6, 8 × 8 i 10 × 10.',
    condition: { type: 'grid_formats', requiredSizes: [4, 6, 8, 10] },
  },
  ...thematicAchievements,
  ...series('world-curiosity', 'Ciekawość świata', [2, 3, 5, 7],
    count => `Ukończ co najmniej jedną planszę w ${count} różnych kategoriach.`,
    requiredCount => ({ type: 'started_categories', requiredCount })),
  ...series('erudite', 'Erudyta', [2, 3, 5, 7],
    count => `Ukończ wszystkie plansze w ${count} różnych kategoriach.`,
    requiredCount => ({ type: 'completed_categories', requiredCount })),
  { id: 'pure-logic', name: 'Czysta logika', description: 'Ukończ planszę, układając wszystkie puzzle ręcznie.', condition: { type: 'completed_attempt', method: 'manual' } },
  { id: 'power-of-knowledge', name: 'Potęga wiedzy', description: 'Ukończ planszę, odsłaniając wszystkie pola quizem.', condition: { type: 'completed_attempt', method: 'quiz' } },
  { id: 'golden-mean', name: 'Złoty środek', description: 'Ukończ planszę, korzystając z obu aktywności.', condition: { type: 'completed_attempt', method: 'mixed' } },
  { id: 'balance', name: 'Równowaga', description: 'Ukończ planszę, uzupełniając dokładnie połowę pól każdą metodą.', condition: { type: 'completed_attempt', method: 'balanced' } },
  { id: 'perfectionist', name: 'Perfekcjonista', description: 'Ukończ planszę bez błędów.', condition: { type: 'completed_attempt', errors: 0 } },
  { id: 'last-chance', name: 'Ostatnia szansa', description: 'Ukończ planszę z jedną pozostałą próbą.', condition: { type: 'completed_attempt', remainingAttempts: 1 } },
  { id: 'precision', name: 'Precyzja', description: 'Ułóż wszystkie puzzle ręcznie bez błędów.', condition: { type: 'completed_attempt', method: 'manual', errors: 0 } },
];
