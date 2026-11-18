import { StyleSheet } from 'react-native';

export type GameTheme = {
  background: string;
  glass: string;
  border: string;
  highlight: string;
  covered: string;
  piece: string;
  accent: string;
};

const science: GameTheme = {
  background: '#101C2C',
  glass: 'rgba(105, 155, 177, 0.16)',
  border: '#54758A',
  highlight: 'rgba(205, 239, 246, 0.08)',
  covered: 'rgba(7, 18, 34, 0.45)',
  piece: '#264F65',
  accent: '#A9E0EE',
};

const history: GameTheme = {
  background: '#24261E',
  glass: 'rgba(167, 157, 113, 0.19)',
  border: '#7C795C',
  highlight: 'rgba(247, 233, 190, 0.08)',
  covered: 'rgba(24, 22, 12, 0.45)',
  piece: '#514D34',
  accent: '#EFDAA6',
};

export function getGameTheme(categoryId?: string): GameTheme {
  return categoryId === 'history' ? history : science;
}

export const gameStyles = StyleSheet.create({
  glass: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  reflection: { position: 'absolute', top: 0, left: 0, right: 0, height: '30%' },
});
