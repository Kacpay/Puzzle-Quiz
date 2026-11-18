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
    type: 'single_choice',
    text: 'Która planeta Układu Słonecznego jest największa?',
    options: [
      { id: 'jupiter', label: 'Jowisz' },
      { id: 'saturn', label: 'Saturn' },
      { id: 'uranus', label: 'Uran' },
    ],
    correctOptionId: 'jupiter',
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
    type: 'single_choice',
    text: 'Którą planetą od Słońca jest Ziemia?',
    options: [
      { id: 'second', label: 'Drugą' },
      { id: 'third', label: 'Trzecią' },
      { id: 'fourth', label: 'Czwartą' },
    ],
    correctOptionId: 'third',
  },
  {
    id: 'solar-5',
    boardId: 'solar-system',
    type: 'single_choice',
    text: 'Która planeta jest nazywana Czerwoną Planetą?',
    options: [
      { id: 'venus', label: 'Wenus' },
      { id: 'jupiter', label: 'Jowisz' },
      { id: 'mars', label: 'Mars' },
    ],
    correctOptionId: 'mars',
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
    type: 'single_choice',
    text: 'Jak nazywają się znaki pisma widoczne na ścianach starożytnych egipskich świątyń?',
    options: [
      { id: 'runes', label: 'Runy' },
      { id: 'hieroglyphs', label: 'Hieroglify' },
      { id: 'cuneiform', label: 'Znaki klinowe' },
    ],
    correctOptionId: 'hieroglyphs',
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
    type: 'single_choice',
    text: 'Jak nazywał się materiał do pisania wyrabiany przez Egipcjan z łodyg rośliny rosnącej nad Nilem?',
    options: [
      { id: 'parchment', label: 'Pergamin' },
      { id: 'linen', label: 'Len' },
      { id: 'papyrus', label: 'Papirus' },
    ],
    correctOptionId: 'papyrus',
  },
];
