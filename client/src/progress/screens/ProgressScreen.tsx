import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSession } from '../../account/SessionProvider';
import { PrimaryButton } from '../../components/PrimaryButton';
import { brassColors, commonStyles, getBrassPalette, libraryColors, libraryStyles } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';
import { evaluateAchievements } from '../achievementEvaluator';
import { AchievementsSection } from '../components/AchievementsSection';
import { calculatePlayerStatistics } from '../playerStatistics';
import { usePlayerProgress } from '../usePlayerProgress';

const palette = getBrassPalette();
const formatPoints = (points: number) => points.toLocaleString('pl-PL');
const formatPercentage = (percentage: number) => `${Math.floor(percentage)}%`;

export function ProgressScreen() {
  const { session } = useSession();
  return <ProgressView key={session?.userId ?? 'guest'} />;
}

function ProgressView() {
  const { progress, errorMessage, retry } = usePlayerProgress();
  const targetBoards = contentCatalog.getTargetBoards();
  const statistics = progress && calculatePlayerStatistics(progress, targetBoards, contentCatalog.getCategories());
  const targetBoardIds = new Set(targetBoards.map(board => board.id));
  const attempts = progress?.gameAttempts?.filter(attempt => targetBoardIds.has(attempt.boardId)) ?? [];
  // Ten sam odczyt postępu aktualizuje statystyki i statusy osiągnięć, także po synchronizacji.
  const achievementStatuses = statistics && evaluateAchievements(contentCatalog.getAchievements(), statistics, attempts);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {errorMessage ? (
        <View style={styles.error}>
          <Text style={{ color: libraryColors.error }}>{errorMessage}</Text>
          <PrimaryButton label="Ponów odczyt" onPress={retry} />
        </View>
      ) : null}
      {!statistics && !errorMessage && <ActivityIndicator color={libraryColors.action} />}
      {statistics && achievementStatuses && (
        <>
          <View style={[styles.card, styles.pointsCard]}>
            <Text style={libraryStyles.muted}>Łączna punktacja</Text>
            <Text style={styles.totalPoints}>{formatPoints(statistics.totalPoints)}</Text>
            <Text style={libraryStyles.muted}>punktów</Text>
          </View>
          <View style={styles.statGrid}>
            <StatisticTile label="Ukończone plansze" value={`${statistics.completedBoardsCount} / ${statistics.totalBoardsCount}`} />
            <StatisticTile label="Ukończenie katalogu" value={formatPercentage(statistics.completionPercentage)} />
            <StatisticTile label="Największa ukończona siatka" value={statistics.largestCompletedGrid ? `${statistics.largestCompletedGrid.rows} × ${statistics.largestCompletedGrid.columns}` : '—'} />
            <StatisticTile label="Najlepszy wynik" value={statistics.bestBoardScore === null ? '—' : formatPoints(statistics.bestBoardScore)} />
          </View>
          <Text style={styles.sectionTitle}>Postęp w kategoriach</Text>
          <View style={[styles.card, styles.categoryList]}>
            {statistics.categoryProgress.map(category => (
              <View key={category.categoryId} style={styles.category}>
                <View style={styles.categoryHeader}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Text style={libraryStyles.muted}>
                    {category.totalBoardsCount === 0 ? 'Brak plansz' : `${category.completedBoardsCount} / ${category.totalBoardsCount}`}
                  </Text>
                </View>
                {category.totalBoardsCount > 0 && (
                  <View
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Postęp: ${category.name}`}
                    accessibilityValue={{ min: 0, max: category.totalBoardsCount, now: category.completedBoardsCount }}
                    style={styles.progressTrack}
                  >
                    <View style={[styles.progressFill, { width: `${category.completionPercentage}%`, backgroundColor: getBrassPalette(category.categoryId).highlight }]} />
                  </View>
                )}
              </View>
            ))}
          </View>
          <AchievementsSection statuses={achievementStatuses} />
        </>
      )}
    </ScrollView>
  );
}

function StatisticTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.card, styles.statTile]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={libraryStyles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, gap: 14 },
  card: { ...commonStyles.card, ...libraryStyles.cardFill, ...libraryStyles.cardFrame, marginBottom: 0 },
  pointsCard: { alignItems: 'center', paddingVertical: 20, gap: 4 },
  totalPoints: { color: palette.highlight, fontSize: 36, fontWeight: '800', textAlign: 'center' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  statTile: { width: '48%', padding: 14, justifyContent: 'center', gap: 6 },
  statValue: { color: brassColors.highlightedText, fontSize: 23, fontWeight: '800' },
  sectionTitle: { color: libraryColors.text, fontWeight: '800', fontSize: 20 },
  categoryList: { gap: 16 },
  category: { gap: 8 },
  categoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  categoryName: { color: libraryColors.text, fontSize: 16, fontWeight: '700' },
  progressTrack: { height: 9, borderRadius: 5, backgroundColor: libraryColors.field, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  error: { gap: 8 },
});
