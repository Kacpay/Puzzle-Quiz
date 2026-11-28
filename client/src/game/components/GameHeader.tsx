import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../config/theme';
import type { GameTheme } from '../gameTheme';

type Props = {
  title: string;
  score?: number;
  attemptsLeft?: number;
  theme: GameTheme;
  onBack: () => void;
};

export function GameHeader({ title, score, attemptsLeft, theme, onBack }: Props) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Wstecz"
        onPress={onBack}
        style={[styles.back, { borderColor: theme.border, backgroundColor: theme.control }]}
      >
        <Text style={[styles.arrow, { color: theme.accent }]}>‹</Text>
      </Pressable>
      <View style={styles.details}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={2}>{title}</Text>
        {score !== undefined && attemptsLeft !== undefined && (
          <View style={styles.counters}>
            <GameCounter label="Punkty" value={score} color={theme.accent} />
            <GameCounter label="Pozostałe próby" value={attemptsLeft} color={theme.accent} />
          </View>
        )}
      </View>
    </View>
  );
}

function GameCounter({ label, value, color }: { label: string; value: number; color: string }) {
  const previous = useRef(value);
  const [highlight] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    highlight.setValue(1);
    const animation = Animated.timing(highlight, {
      toValue: 0,
      duration: 520,
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [highlight, value]);

  const textColor = highlight.interpolate({ inputRange: [0, 1], outputRange: [color, '#FFFFFF'] });
  return <Animated.Text style={[styles.counter, { color: textColor }]}>{label} {value}</Animated.Text>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 44, minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 30, lineHeight: 34 },
  details: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  counters: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 },
  counter: { fontSize: 13, fontWeight: '600' },
});
