import type { ImageRequireSource } from 'react-native';

import sharedLibraryWallpaper from '../../assets/backgrounds/shared-library.webp';
import libraryWallpaper from '../../assets/puzzlequiz-tapeta-logowania.webp';
import { colors } from './theme';

export type ScreenBackgroundConfig = {
  color: string;
  image?: ImageRequireSource;
};

export const libraryBackground: ScreenBackgroundConfig = {
  color: '#2B1C14',
  image: libraryWallpaper,
};

export const sharedBackground: ScreenBackgroundConfig = {
  color: '#30251C',
  image: sharedLibraryWallpaper,
};

const unknownCategoryBackground: ScreenBackgroundConfig = { color: colors.background };

const categoryBackgrounds = new Map<string, ScreenBackgroundConfig>([
  ['geography', { color: '#1D3039' }],
  ['history', { color: '#24261E' }],
  ['science', { color: '#101C2C' }],
]);

export function getCategoryBackground(categoryId: string | undefined): ScreenBackgroundConfig {
  return (categoryId === undefined ? undefined : categoryBackgrounds.get(categoryId)) ?? unknownCategoryBackground;
}
