import { useState, type ReactNode } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../config/theme';
import { gameStyles, type GameTheme } from '../gameTheme';

const views = ['Quiz', 'Puzzle'] as const;

type Props = { theme: GameTheme; interactionLocked?: boolean } & (
  | { quiz: ReactNode; puzzles: ReactNode; notice?: never }
  | { notice: ReactNode; quiz?: never; puzzles?: never }
);

export function ActivityPanel({ theme, quiz, puzzles, notice, interactionLocked }: Props) {
  const [view, setView] = useState<(typeof views)[number]>('Quiz');
  const [swipe] = useState(() => {
    let rejected = false;
    let capturedX = 0;
    let capturedY = 0;

    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (_, { numberActiveTouches }) => {
        rejected = numberActiveTouches !== 1;
        return false;
      },
      onMoveShouldSetPanResponderCapture: (_, { dx, dy, numberActiveTouches }) => {
        if (rejected || numberActiveTouches !== 1) return false;
        const horizontal = Math.abs(dx);
        const vertical = Math.abs(dy);
        if (Math.max(horizontal, vertical) < 10) return false;
        if (horizontal < vertical * 1.4) {
          rejected = true;
          return false;
        }
        capturedX = dx;
        capturedY = dy;
        return true;
      },
      onPanResponderStart: (_, { numberActiveTouches }) => {
        if (numberActiveTouches > 1) rejected = true;
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        // PanResponder zeruje przesunięcie przy przejęciu gestu, więc doliczamy ruch sprzed przejęcia.
        const horizontal = capturedX + dx;
        const vertical = capturedY + dy;
        if (!rejected && Math.abs(horizontal) >= 45 && Math.abs(horizontal) >= Math.abs(vertical) * 1.4) {
          setView(horizontal < 0 ? 'Puzzle' : 'Quiz');
        }
      },
    });
  });

  return (
    <View style={styles.activity}>
      {notice === undefined && (
        <View accessibilityRole="tablist" style={styles.switcher}>
          {views.map((name) => {
            const selected = view === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected, disabled: interactionLocked }}
                disabled={interactionLocked}
                onPress={() => setView(name)}
                style={[
                  styles.tab,
                  { backgroundColor: theme.glass, borderColor: selected ? theme.accent : theme.border },
                ]}
              >
                <Text style={[styles.label, { color: selected ? theme.accent : colors.muted }]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <View
        {...(notice === undefined && !interactionLocked ? swipe.panHandlers : undefined)}
        style={[gameStyles.glass, styles.activity, { backgroundColor: theme.glass, borderColor: theme.border }]}
      >
        <View pointerEvents="none" style={[gameStyles.reflection, { backgroundColor: theme.highlight }]} />
        <ScrollView
          key={notice === undefined ? view : 'notice'}
          directionalLockEnabled
          scrollEnabled={!interactionLocked}
          style={styles.activity}
          contentContainerStyle={styles.content}
        >
          {notice ?? (view === 'Quiz' ? quiz : puzzles)}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  activity: { flex: 1 },
  switcher: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 11 },
  label: { fontSize: 15, fontWeight: '700' },
  content: { padding: 14 },
});
