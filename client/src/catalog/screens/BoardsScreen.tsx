import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BrassButton } from '../../components/BrassButton';
import { PrimaryButton } from '../../components/PrimaryButton';
import { brassColors, commonStyles, getBrassPalette } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';
import type { Category } from '../../models/content';
import { usePlayerProgress } from '../../progress/usePlayerProgress';
import { getBoardAvailability } from '../boardAvailability';

export function BoardsScreen({ category }: { category: Category | undefined }) {
  const router = useRouter();
  const categoryBoards = category ? contentCatalog.getBoardsByCategoryId(category.id) : [];
  const palette = getBrassPalette(category?.id);
  const { progress, errorMessage, retry } = usePlayerProgress();
  const availability = category ? getBoardAvailability(category.id, progress) : undefined;

  return (
    <View style={commonStyles.screenContent}>
      <FlatList
        style={{ flex: 1 }}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={
          <View>
            <Text style={commonStyles.subtitle}>{category?.description ?? 'Nie znaleziono kategorii.'}</Text>
            {category && categoryBoards.length > 0 && (errorMessage ? (
              <View style={styles.progressMessage}>
                <Text style={commonStyles.subtitle}>{errorMessage}</Text>
                <PrimaryButton label="Ponów odczyt" palette={palette} onPress={retry} />
              </View>
            ) : !progress && <ActivityIndicator color={palette.highlight} style={styles.progressMessage} />)}
          </View>
        }
        ListEmptyComponent={category ? <Text style={commonStyles.subtitle}>W tej kategorii nie ma jeszcze plansz.</Text> : undefined}
        data={categoryBoards}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const status = availability?.get(item.id);
          const disabled = status !== 'available' && status !== 'completed';
          const label = status === 'completed' ? 'Zagraj ponownie' :
            status === 'available' ? 'Rozpocznij' :
            status === 'locked' ? '🔒 Zablokowana' : 'Oczekiwanie na postęp';
          return (
            <BrassButton
              accessibilityLabel={`${item.name}: ${label}`}
              accessibilityState={{ disabled }}
              disabled={disabled}
              palette={palette}
              style={[styles.tile, disabled && styles.disabledTile]}
              onPress={() => router.navigate(`/game/${item.id}`)}
            >
              <Text style={{ color: brassColors.highlightedText, fontSize: 18, fontWeight: '800' }}>{item.name}</Text>
              <Text style={{ color: brassColors.text, marginVertical: 8 }}>{item.description}</Text>
              <Text style={{ color: brassColors.text }}>
                Puzzle: {item.grid.rows} × {item.grid.columns} elementów
              </Text>
              <Text style={{ color: palette.highlight, fontWeight: '700', marginTop: 12 }}>{label}</Text>
            </BrassButton>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'space-between', alignItems: 'stretch' },
  tile: { width: '48%', padding: 12, marginBottom: 14, borderRadius: 18 },
  disabledTile: { opacity: 0.6 },
  progressMessage: { marginBottom: 12 },
});
