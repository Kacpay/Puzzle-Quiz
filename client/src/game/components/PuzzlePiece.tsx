import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View, type ImageRequireSource } from 'react-native';

import type { GameTheme } from '../gameTheme';

export function PuzzlePiece({
  pieceId, image, theme, flashDuration,
}: { pieceId: number; image?: ImageRequireSource; theme: GameTheme; flashDuration?: number }) {
  const hasImage = image !== undefined;

  return (
    <View
      accessible
      accessibilityLabel={`Puzzel ${pieceId + 1}`}
      style={hasImage ? styles.imagePiece : [styles.piece, { backgroundColor: theme.piece, borderColor: theme.border }]}
    >
      {hasImage
        ? <Image accessible={false} source={image} resizeMode="stretch" style={styles.image} />
        : <View pointerEvents="none" style={[styles.inset, { borderColor: theme.highlight }]} />}
      {flashDuration !== undefined && (
        <PuzzleFlash color={theme.accent} duration={flashDuration} squared={hasImage} />
      )}
      {!hasImage && (
        <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.number, { color: theme.accent }]}>
          {pieceId + 1}
        </Text>
      )}
    </View>
  );
}

function PuzzleFlash({ color, duration, squared }: { color: string; duration: number; squared: boolean }) {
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

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, !squared && styles.roundedFlash, { backgroundColor: color, opacity }]}
    />
  );
}

const styles = StyleSheet.create({
  piece: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1 },
  imagePiece: { flex: 1 },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  inset: { ...StyleSheet.absoluteFill, margin: 4, borderRadius: 6, borderWidth: 1 },
  roundedFlash: { borderRadius: 9 },
  number: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
