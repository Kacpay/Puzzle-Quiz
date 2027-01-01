import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BrassButton } from '../../components/BrassButton';
import { brassColors, commonStyles, getBrassPalette } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';
import type { Category } from '../../models/content';

export function BoardsScreen({ category }: { category: Category | undefined }) {
  const router = useRouter();
  const categoryBoards = category ? contentCatalog.getBoardsByCategoryId(category.id) : [];
  const palette = getBrassPalette(category?.id);

  return (
    <View style={commonStyles.screenContent}>
      <FlatList
        style={{ flex: 1 }}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={<Text style={commonStyles.subtitle}>{category?.description ?? 'Nie znaleziono kategorii.'}</Text>}
        ListEmptyComponent={category ? <Text style={commonStyles.subtitle}>W tej kategorii nie ma jeszcze plansz.</Text> : undefined}
        data={categoryBoards}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BrassButton
            accessibilityLabel={`Rozpocznij planszę: ${item.name}`}
            palette={palette}
            style={styles.tile}
            onPress={() => router.navigate(`/game/${item.id}`)}
          >
            <Text style={{ color: brassColors.highlightedText, fontSize: 18, fontWeight: '800' }}>{item.name}</Text>
            <Text style={{ color: brassColors.text, marginVertical: 8 }}>{item.description}</Text>
            <Text style={{ color: brassColors.text }}>
              Puzzle: {item.grid.rows} × {item.grid.columns} elementów
            </Text>
            <Text style={{ color: palette.highlight, fontWeight: '700', marginTop: 12 }}>Rozpocznij</Text>
          </BrassButton>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'space-between', alignItems: 'stretch' },
  tile: { width: '48%', padding: 12, marginBottom: 14, borderRadius: 18 },
});
