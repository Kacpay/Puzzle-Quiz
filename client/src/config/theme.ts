import { StyleSheet } from 'react-native';

export const colors = {
  background: '#101827',
  surface: '#1B2940',
  primary: '#55D6BE',
  secondary: '#FFCC66',
  text: '#F5F7FA',
  muted: '#AAB7C8',
  danger: '#FF7676',
  border: '#30415D',
};

export const libraryColors = {
  text: '#FCFAF4',
  muted: '#E5D9C8',
  action: '#B9C2AC',
  field: '#303129',
  outline: '#88704A',
  error: '#FFCDC1',
  entryPanel: 'rgba(42, 34, 26, 0.52)',
  panelBorder: 'rgba(188, 151, 96, 0.58)',
  headingGradient: [
    'rgba(35, 38, 29, 0.62)',
    'rgba(35, 38, 29, 0.32)',
    'rgba(35, 38, 29, 0)',
  ] as const,
  headingGradientLocations: [0, 0.62, 1] as const,
  categoryTitleShadow: 'rgba(27, 18, 12, 0.9)',
  categoryListGradient: [
    'rgba(27, 29, 21, 0.60)',
    'rgba(26, 25, 19, 0.44)',
    'rgba(23, 20, 17, 0.20)',
  ] as const,
  categoryListHighlight: 'rgba(200, 170, 110, 0.32)',
  card: 'rgba(48, 53, 42, 0.88)',
  header: '#303129',
};

export const entryLogoLayout = {
  width: 267,
  maxWidth: '78%',
  height: 89,
  marginBottom: 16,
} as const;

export function getEntryLogoTop(safeAreaTop: number) {
  return Math.max(29, safeAreaTop + 5);
}

export type BrassPalette = {
  surface: readonly [string, string, string];
  frame: string;
  highlight: string;
  selected: string;
};

const libraryBrassPalette: BrassPalette = {
  surface: ['#45483A', '#35382D', '#2C2B22'],
  frame: '#88704A',
  highlight: '#C8AA6E',
  selected: '#515A47',
};

const categoryBrassPalettes = new Map<string, BrassPalette>([
  ['history', {
    surface: ['#5C3530', '#412622', '#2F1E1A'],
    frame: '#937551',
    highlight: '#CBA46F',
    selected: '#694436',
  }],
  ['science', {
    surface: ['#34415A', '#222F47', '#172237'],
    frame: '#8E805C',
    highlight: '#CEBB8A',
    selected: '#414E66',
  }],
  ['geography', {
    surface: ['#34545A', '#234148', '#192F36'],
    frame: '#877953',
    highlight: '#BFA975',
    selected: '#3D5858',
  }],
]);

export function getBrassPalette(categoryId?: string): BrassPalette {
  return (categoryId === undefined ? undefined : categoryBrassPalettes.get(categoryId)) ?? libraryBrassPalette;
}

export const brassColors = {
  text: '#F3E6CF',
  highlightedText: '#FFF6E3',
  dividerGradient: [libraryBrassPalette.highlight, libraryBrassPalette.frame] as const,
  bottomNavigationSelectedGradient: ['#847B4C', '#605D40', '#414A36'] as const,
  correct: ['#305638', '#23452E', '#192D1F'] as const,
  incorrect: ['#64363A', '#4D292C', '#341D22'] as const,
};

export const brassStyles = StyleSheet.create({
  frame: { borderWidth: 1, overflow: 'hidden' },
  pressed: { transform: [{ translateY: 1 }] },
});

export const libraryStyles = StyleSheet.create({
  text: { color: libraryColors.text },
  muted: { color: libraryColors.muted },
  cardFill: { backgroundColor: libraryColors.card },
  cardFrame: { borderColor: libraryColors.panelBorder },
});

const screenContent = { flex: 1, padding: 24 };

export const commonStyles = StyleSheet.create({
  screenContent,
  screen: {
    ...screenContent,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    padding: 18,
  },
});
