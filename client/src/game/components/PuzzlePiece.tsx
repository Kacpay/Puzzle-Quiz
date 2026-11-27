import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import type { GameTheme } from '../gameTheme';

export function PuzzlePiece({
  pieceId, theme, flashDuration,
}: { pieceId: number; theme: GameTheme; flashDuration?: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`Puzzel ${pieceId + 1}`}
      style={[styles.piece, { backgroundColor: theme.piece, borderColor: theme.border }]}
    >
      <View pointerEvents="none" style={[styles.inset, { borderColor: theme.highlight }]} />
      {flashDuration !== undefined && <PuzzleFlash color={theme.accent} duration={flashDuration} />}
      <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.number, { color: theme.accent }]}>
        {pieceId + 1}
      </Text>
    </View>
  );
}

function PuzzleFlash({ color, duration }: { color: string; duration: number }) {
  const [opacity] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    opacity.setValue(0.65);
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration,
      useNativeDriver: true,
      isInteraction: false,
    });
    fade.start();
    return () => fade.stop();
  }, [duration, opacity]);

  return <Animated.View pointerEvents="none" style={[styles.flash, { backgroundColor: color, opacity }]} />;
}

const styles = StyleSheet.create({
  piece: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1 },
  inset: { ...StyleSheet.absoluteFill, margin: 4, borderRadius: 6, borderWidth: 1 },
  flash: { ...StyleSheet.absoluteFill, borderRadius: 9 },
  number: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
