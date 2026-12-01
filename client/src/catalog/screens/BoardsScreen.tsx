import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';
import type { Category } from '../../models/content';

export function BoardsScreen({ category }: { category: Category | undefined }) {
  const router = useRouter();
  const categoryBoards = category ? contentCatalog.getBoardsByCategoryId(category.id) : [];

  return (
    <View style={commonStyles.screenContent}>
      <FlatList
        style={{ flex: 1 }}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={<Text style={commonStyles.subtitle}>{category?.description ?? 'Nie znaleziono kategorii.'}</Text>}
        ListEmptyComponent={category ? <Text style={commonStyles.subtitle}>W tej kategorii nie ma jeszcze plansz.</Text> : null}
        data={categoryBoards}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Rozpocznij planszę: ${item.name}`}
            style={({ pressed }) => [commonStyles.card, styles.tile, pressed && { opacity: 0.7 }]}
            onPress={() => router.push(`/game/${item.id}`)}
          >
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{item.name}</Text>
            <Text style={{ color: colors.muted, marginVertical: 8 }}>{item.description}</Text>
            <Text style={{ color: colors.secondary }}>
              Puzzle: {item.grid.rows} × {item.grid.columns} elementów
            </Text>
            <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 12 }}>Rozpocznij</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'space-between', alignItems: 'stretch' },
  tile: { width: '48%', padding: 12 },
});
