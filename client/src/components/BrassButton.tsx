import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { brassColors, brassStyles, getBrassPalette, type BrassPalette } from '../config/theme';

type Props = PropsWithChildren<Omit<PressableProps, 'children' | 'style'> & {
  palette?: BrassPalette;
  emphasized?: boolean;
  feedback?: 'correct' | 'incorrect';
  style?: StyleProp<ViewStyle>;
}>;

const defaultPalette = getBrassPalette();

export function BrassButton({
  children, palette = defaultPalette, emphasized = false, feedback, style, ...pressableProps
}: Props) {
  const gradient = feedback
    ? brassColors[feedback]
    : emphasized
      ? [palette.selected, palette.surface[0], palette.surface[1]] as const
      : palette.surface;

  return (
    <Pressable
      accessibilityRole="button"
      {...pressableProps}
      style={({ pressed }) => [
        styles.button,
        brassStyles.frame,
        { borderColor: palette.frame, borderTopColor: palette.highlight },
        style,
        pressed && brassStyles.pressed,
      ]}
    >
      <LinearGradient pointerEvents="none" colors={gradient} style={StyleSheet.absoluteFill} />
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 12 },
});
