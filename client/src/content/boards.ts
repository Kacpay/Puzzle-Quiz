import type { Board } from '../models/content';

export const boards: Board[] = [
  {
    id: 'solar-system',
    categoryId: 'science',
    name: 'Układ słoneczny',
    description: 'Odsłoń ilustrację planet naszego układu.',
    image: 'solar-system',
    grid: { rows: 2, columns: 3 },
  },
  {
    id: 'ancient-egypt',
    categoryId: 'history',
    name: 'Starożytny Egipt',
    description: 'Odkryj tajemnice cywilizacji nad Nilem.',
    image: 'ancient-egypt',
    grid: { rows: 2, columns: 2 },
  },
];
