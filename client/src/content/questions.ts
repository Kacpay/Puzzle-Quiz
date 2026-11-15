import type { Question } from '../models/content';

export const questions: Question[] = [
  {
    id: 'solar-1',
    boardId: 'solar-system',
    type: 'single_choice',
    text: 'Która planeta jest najbliżej Słońca?',
    options: [
      { id: 'venus', label: 'Wenus' },
      { id: 'mercury', label: 'Merkury' },
      { id: 'mars', label: 'Mars' },
    ],
    correctOptionId: 'mercury',
  },
  {
    id: 'solar-2',
    boardId: 'solar-system',
    type: 'true_false',
    text: 'Jowisz jest największą planetą Układu Słonecznego.',
    options: [
      { id: 'true', label: 'Prawda' },
      { id: 'false', label: 'Fałsz' },
    ],
    correctOptionId: 'true',
  },
  {
    id: 'solar-3',
    boardId: 'solar-system',
    type: 'single_choice',
    text: 'Która planeta słynie z wyraźnych pierścieni?',
    options: [
      { id: 'saturn', label: 'Saturn' },
      { id: 'earth', label: 'Ziemia' },
      { id: 'neptune', label: 'Neptun' },
    ],
    correctOptionId: 'saturn',
  },
  {
    id: 'solar-4',
    boardId: 'solar-system',
    type: 'true_false',
    text: 'Ziemia jest trzecią planetą od Słońca.',
    options: [
      { id: 'true', label: 'Prawda' },
      { id: 'false', label: 'Fałsz' },
    ],
    correctOptionId: 'true',
  },
  {
    id: 'solar-5',
    boardId: 'solar-system',
    type: 'matching',
    text: 'Połącz planetę z jej charakterystyczną cechą.',
    pairs: [
      { left: 'Mars', right: 'Czerwona planeta' },
      { left: 'Wenus', right: 'Najgorętsza planeta' },
    ],
  },
  {
    id: 'solar-6',
    boardId: 'solar-system',
    type: 'single_choice',
    text: 'Jak nazywa się naturalny satelita Ziemi?',
    options: [
      { id: 'moon', label: 'Księżyc' },
      { id: 'sun', label: 'Słońce' },
      { id: 'phobos', label: 'Fobos' },
    ],
    correctOptionId: 'moon',
  },
  {
    id: 'egypt-1',
    boardId: 'ancient-egypt',
    type: 'single_choice',
    text: 'Nad jaką rzeką rozwinęła się cywilizacja Egiptu?',
    options: [
      { id: 'nile', label: 'Nil' },
      { id: 'amazon', label: 'Amazonka' },
      { id: 'danube', label: 'Dunaj' },
    ],
    correctOptionId: 'nile',
  },
  {
    id: 'egypt-2',
    boardId: 'ancient-egypt',
    type: 'true_false',
    text: 'Hieroglify były systemem pisma starożytnych Egipcjan.',
    options: [
      { id: 'true', label: 'Prawda' },
      { id: 'false', label: 'Fałsz' },
    ],
    correctOptionId: 'true',
  },
  {
    id: 'egypt-3',
    boardId: 'ancient-egypt',
    type: 'single_choice',
    text: 'Jak nazywali się władcy starożytnego Egiptu?',
    options: [
      { id: 'pharaohs', label: 'Faraonowie' },
      { id: 'senators', label: 'Senatorowie' },
      { id: 'consuls', label: 'Konsulowie' },
    ],
    correctOptionId: 'pharaohs',
  },
  {
    id: 'egypt-4',
    boardId: 'ancient-egypt',
    type: 'matching',
    text: 'Połącz pojęcie z jego znaczeniem.',
    pairs: [
      { left: 'Piramida', right: 'Grobowiec' },
      { left: 'Papirus', right: 'Materiał piśmienniczy' },
    ],
  },
];
