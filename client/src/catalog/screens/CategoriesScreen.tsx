import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';

export function CategoriesScreen() {
  const router = useRouter();
  return (
    <View style={commonStyles.screen}>
      <FlatList
        style={{ flex: 1 }}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={<Text style={commonStyles.subtitle}>Wybierz temat, który chcesz dziś odkrywać.</Text>}
        data={contentCatalog.getCategories()}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            style={({ pressed }) => [commonStyles.card, styles.tile, pressed && { opacity: 0.7 }]}
            onPress={() => router.push({ pathname: '/boards', params: { categoryId: item.id } })}
          >
            <Text style={{ fontSize: 32 }}>{item.icon}</Text>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 8 }}>{item.name}</Text>
            <Text style={{ color: colors.muted, marginTop: 5 }}>{item.description}</Text>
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
