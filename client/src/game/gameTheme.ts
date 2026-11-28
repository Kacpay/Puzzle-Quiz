import { StyleSheet } from 'react-native';

export type GameTheme = {
  background: string;
  glass: string;
  control: string;
  border: string;
  highlight: string;
  covered: string;
  emptyField: string;
  piece: string;
  accent: string;
};

const science: GameTheme = {
  background: '#101C2C',
  glass: 'rgba(34, 55, 71, 0.78)',
  control: '#1F3443',
  border: '#54758A',
  highlight: 'rgba(205, 239, 246, 0.08)',
  covered: 'rgba(7, 18, 34, 0.45)',
  emptyField: 'rgba(7, 18, 34, 0.23)',
  piece: '#264F65',
  accent: '#A9E0EE',
};

const history: GameTheme = {
  background: '#24261E',
  glass: 'rgba(66, 64, 47, 0.78)',
  control: '#38382B',
  border: '#7C795C',
  highlight: 'rgba(247, 233, 190, 0.08)',
  covered: 'rgba(24, 22, 12, 0.45)',
  emptyField: 'rgba(24, 22, 12, 0.23)',
  piece: '#514D34',
  accent: '#EFDAA6',
};

export function getGameTheme(categoryId?: string): GameTheme {
  return categoryId === 'history' ? history : science;
}

export const gameStyles = StyleSheet.create({
  glass: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
});
