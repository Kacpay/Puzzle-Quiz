import solarTopLeft from '../../assets/puzzles/solar-system/piece-0.webp';
import solarTopRight from '../../assets/puzzles/solar-system/piece-1.webp';
import solarBottomLeft from '../../assets/puzzles/solar-system/piece-2.webp';
import solarBottomRight from '../../assets/puzzles/solar-system/piece-3.webp';
import egyptTopLeft from '../../assets/puzzles/ancient-egypt/piece-0.webp';
import egyptTopRight from '../../assets/puzzles/ancient-egypt/piece-1.webp';
import egyptBottomLeft from '../../assets/puzzles/ancient-egypt/piece-2.webp';
import egyptBottomRight from '../../assets/puzzles/ancient-egypt/piece-3.webp';
import earthPiece0 from '../../assets/puzzles/blue-planet/piece-0.webp';
import earthPiece1 from '../../assets/puzzles/blue-planet/piece-1.webp';
import earthPiece2 from '../../assets/puzzles/blue-planet/piece-2.webp';
import earthPiece3 from '../../assets/puzzles/blue-planet/piece-3.webp';
import earthPiece4 from '../../assets/puzzles/blue-planet/piece-4.webp';
import earthPiece5 from '../../assets/puzzles/blue-planet/piece-5.webp';
import earthPiece6 from '../../assets/puzzles/blue-planet/piece-6.webp';
import earthPiece7 from '../../assets/puzzles/blue-planet/piece-7.webp';
import earthPiece8 from '../../assets/puzzles/blue-planet/piece-8.webp';
import earthPiece9 from '../../assets/puzzles/blue-planet/piece-9.webp';
import earthPiece10 from '../../assets/puzzles/blue-planet/piece-10.webp';
import earthPiece11 from '../../assets/puzzles/blue-planet/piece-11.webp';
import earthPiece12 from '../../assets/puzzles/blue-planet/piece-12.webp';
import earthPiece13 from '../../assets/puzzles/blue-planet/piece-13.webp';
import earthPiece14 from '../../assets/puzzles/blue-planet/piece-14.webp';
import earthPiece15 from '../../assets/puzzles/blue-planet/piece-15.webp';
import nilePiece0 from '../../assets/puzzles/gift-of-the-nile/piece-0.webp';
import nilePiece1 from '../../assets/puzzles/gift-of-the-nile/piece-1.webp';
import nilePiece2 from '../../assets/puzzles/gift-of-the-nile/piece-2.webp';
import nilePiece3 from '../../assets/puzzles/gift-of-the-nile/piece-3.webp';
import nilePiece4 from '../../assets/puzzles/gift-of-the-nile/piece-4.webp';
import nilePiece5 from '../../assets/puzzles/gift-of-the-nile/piece-5.webp';
import nilePiece6 from '../../assets/puzzles/gift-of-the-nile/piece-6.webp';
import nilePiece7 from '../../assets/puzzles/gift-of-the-nile/piece-7.webp';
import nilePiece8 from '../../assets/puzzles/gift-of-the-nile/piece-8.webp';
import nilePiece9 from '../../assets/puzzles/gift-of-the-nile/piece-9.webp';
import nilePiece10 from '../../assets/puzzles/gift-of-the-nile/piece-10.webp';
import nilePiece11 from '../../assets/puzzles/gift-of-the-nile/piece-11.webp';
import nilePiece12 from '../../assets/puzzles/gift-of-the-nile/piece-12.webp';
import nilePiece13 from '../../assets/puzzles/gift-of-the-nile/piece-13.webp';
import nilePiece14 from '../../assets/puzzles/gift-of-the-nile/piece-14.webp';
import nilePiece15 from '../../assets/puzzles/gift-of-the-nile/piece-15.webp';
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

  {
    id: 'blue-planet',
    categoryId: 'science',
    name: 'Błękitna Planeta',
    description: 'Poznaj Ziemię jako planetę, jej ruchy i miejsce w Układzie Słonecznym.',
    image: 'blue-planet',
    pieceImages: [
      earthPiece0, earthPiece1, earthPiece2, earthPiece3,
      earthPiece4, earthPiece5, earthPiece6, earthPiece7,
      earthPiece8, earthPiece9, earthPiece10, earthPiece11,
      earthPiece12, earthPiece13, earthPiece14, earthPiece15,
    ],
    grid: { rows: 4, columns: 4 },
    minimumQuestionCount: 12,
  },
  {
    id: 'gift-of-the-nile',
    categoryId: 'history',
    name: 'Dar Nilu',
    description: 'Odkryj tajemnice starożytnego Egiptu, jego monumentalnych budowli i życia nad Nilem.',
    image: 'gift-of-the-nile',
    pieceImages: [
      nilePiece0, nilePiece1, nilePiece2, nilePiece3,
      nilePiece4, nilePiece5, nilePiece6, nilePiece7,
      nilePiece8, nilePiece9, nilePiece10, nilePiece11,
      nilePiece12, nilePiece13, nilePiece14, nilePiece15,
    ],
    grid: { rows: 4, columns: 4 },
    minimumQuestionCount: 12,
  },
];
