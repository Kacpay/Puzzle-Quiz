import { StyleSheet } from 'react-native';
import { getBrassPalette, type BrassPalette } from '../config/theme';

export type GameTheme = {
  glass: string;
  buttons: BrassPalette;
  border: string;
  highlight: string;
  emptyField: string;
  piece: string;
  accent: string;
  answerText: string;
};

const science: GameTheme = {
  glass: 'rgba(34, 55, 71, 0.78)',
  buttons: getBrassPalette('science'),
  border: '#54758A',
  highlight: 'rgba(205, 239, 246, 0.08)',
  emptyField: 'rgba(7, 18, 34, 0.23)',
  piece: '#264F65',
  accent: '#A9E0EE',
  answerText: '#F3E6CF',
};

const history: GameTheme = {
  glass: 'rgba(66, 64, 47, 0.78)',
  buttons: getBrassPalette('history'),
  border: '#7C795C',
  highlight: 'rgba(247, 233, 190, 0.08)',
  emptyField: 'rgba(24, 22, 12, 0.23)',
  piece: '#514D34',
  accent: '#EFDAA6',
  answerText: '#E8EDF2',
};

export function getGameTheme(categoryId?: string): GameTheme {
  return categoryId === 'history' ? history : science;
}

export const gameStyles = StyleSheet.create({
  glass: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
});
