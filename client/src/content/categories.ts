import astronomyTile from '../../assets/category-tiles/astronomy.webp';
import geographyTile from '../../assets/category-tiles/geography.webp';
import historyTile from '../../assets/category-tiles/history.webp';
import type { Category } from '../models/content';

export const categories: Category[] = [
  {
    id: 'geography',
    name: 'Geografia',
    description: 'Odkrywaj mapy, krajobrazy i miejsca na świecie.',
    icon: '🌍',
    tileImage: geographyTile,
  },
  {
    // Dotychczasowy identyfikator nadal łączy kategorię z planszą „Układ słoneczny”.
    id: 'science',
    name: 'Astronomia',
    description: 'Odkrywaj planety, gwiazdy i kosmos.',
    icon: '🪐',
    tileImage: astronomyTile,
  },
  {
    id: 'history',
    name: 'Historia',
    description: 'Poznaj najważniejsze wydarzenia i postacie.',
    icon: '🏛️',
    tileImage: historyTile,
  },
];
