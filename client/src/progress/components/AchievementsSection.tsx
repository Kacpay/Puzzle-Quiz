import { StyleSheet, Text, View } from 'react-native';

import { brassColors, commonStyles, getBrassPalette, libraryColors, libraryStyles } from '../../config/theme';
import type { AchievementCondition } from '../../models/content';
import type { AchievementStatus } from '../achievementEvaluator';

const palette = getBrassPalette();
const symbols: Record<AchievementCondition['type'], string> = {
  completed_attempt: '★',
  completed_boards: '✦',
  all_boards: '★',
  total_points: '◆',
  minimum_grid: '▦',
  grid_formats: '▦',
  completed_category: '✧',
  started_categories: '◎',
  completed_categories: '★',
};

export function AchievementsSection({ statuses }: { statuses: readonly AchievementStatus[] }) {
  const unlockedCount = statuses.filter(({ unlocked }) => unlocked).length;
  const percentage = statuses.length ? unlockedCount / statuses.length * 100 : 0;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Osiągnięcia</Text>
        <Text style={styles.counter}>{unlockedCount} / {statuses.length}</Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Odblokowane osiągnięcia"
        accessibilityValue={{ min: 0, max: statuses.length, now: unlockedCount }}
        style={styles.progressTrack}
      >
        <View style={[styles.progressFill, { width: `${percentage}%` }]} />
      </View>
      {statuses.map(({ achievement, unlocked }) => (
        <View key={achievement.id} style={[styles.card, unlocked && styles.unlockedCard]}>
          <View aria-hidden style={[styles.iconFrame, unlocked && styles.unlockedIconFrame]}>
            <Text style={[styles.icon, unlocked && styles.unlockedText]}>{symbols[achievement.condition.type]}</Text>
          </View>
          <View style={styles.details}>
            <Text style={[styles.name, unlocked && styles.unlockedText]}>{achievement.name}</Text>
            <Text style={libraryStyles.muted}>{achievement.description}</Text>
            <Text style={[styles.status, unlocked && styles.unlockedText]}>
              {unlocked ? '✓ Odblokowane' : 'Zablokowane'}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  title: { color: libraryColors.text, fontSize: 20, fontWeight: '800' },
  counter: { color: palette.highlight, fontSize: 18, fontWeight: '800' },
  progressTrack: { height: 9, borderRadius: 5, backgroundColor: libraryColors.field, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: palette.highlight },
  card: {
    ...commonStyles.card,
    ...libraryStyles.cardFill,
    ...libraryStyles.cardFrame,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 0,
  },
  unlockedCard: { backgroundColor: palette.selected, borderColor: palette.highlight },
  iconFrame: { width: 44, height: 44, borderRadius: 12, backgroundColor: libraryColors.field, alignItems: 'center', justifyContent: 'center' },
  unlockedIconFrame: { backgroundColor: palette.surface[2], borderColor: palette.frame, borderWidth: 1 },
  icon: { color: libraryColors.muted, fontSize: 26 },
  details: { flex: 1, gap: 4 },
  name: { color: libraryColors.text, fontSize: 16, fontWeight: '700' },
  status: { color: libraryColors.muted, fontSize: 12, fontWeight: '600' },
  unlockedText: { color: brassColors.highlightedText },
});
