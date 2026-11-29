import solarTopLeft from '../../assets/puzzles/solar-system/piece-0.png';
import solarTopRight from '../../assets/puzzles/solar-system/piece-1.png';
import solarBottomLeft from '../../assets/puzzles/solar-system/piece-2.png';
import solarBottomRight from '../../assets/puzzles/solar-system/piece-3.png';
import egyptTopLeft from '../../assets/puzzles/ancient-egypt/piece-0.png';
import egyptTopRight from '../../assets/puzzles/ancient-egypt/piece-1.png';
import egyptBottomLeft from '../../assets/puzzles/ancient-egypt/piece-2.png';
import egyptBottomRight from '../../assets/puzzles/ancient-egypt/piece-3.png';
import type { Board } from '../models/content';

export const boards: Board[] = [
  {
    id: 'solar-system',
    categoryId: 'science',
    name: 'Układ słoneczny',
    description: 'Odsłoń ilustrację planet naszego układu.',
    image: 'solar-system',
    pieceImages: [solarTopLeft, solarTopRight, solarBottomLeft, solarBottomRight],
    grid: { rows: 2, columns: 2 },
  },
  {
    id: 'ancient-egypt',
    categoryId: 'history',
    name: 'Starożytny Egipt',
    description: 'Odkryj tajemnice cywilizacji nad Nilem.',
    image: 'ancient-egypt',
    pieceImages: [egyptTopLeft, egyptTopRight, egyptBottomLeft, egyptBottomRight],
    grid: { rows: 2, columns: 2 },
  },
];
