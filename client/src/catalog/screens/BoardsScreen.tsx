import { FlatList, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { contentCatalog } from '../../content/catalog';

export function BoardsScreen() {
  const router = useRouter();
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const category = contentCatalog.getCategories().find((item) => item.id === categoryId);
  const categoryBoards = category ? contentCatalog.getBoardsByCategoryId(category.id) : [];

  return (
    <View style={commonStyles.screen}>
      <Text style={commonStyles.subtitle}>{category?.description ?? 'Nie znaleziono kategorii.'}</Text>
      <FlatList
        data={categoryBoards}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={commonStyles.card}>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{item.name}</Text>
            <Text style={{ color: colors.muted, marginVertical: 8 }}>{item.description}</Text>
            <Text style={{ color: colors.secondary }}>
              Puzzle: {item.grid.rows} × {item.grid.columns} elementów
            </Text>
            <PrimaryButton label="Rozpocznij planszę" onPress={() => router.push(`/game/${item.id}`)} />
          </View>
        )}
      />
    </View>
  );
}
