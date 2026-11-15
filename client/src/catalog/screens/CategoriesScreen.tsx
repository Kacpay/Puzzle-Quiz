import { FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';

export function CategoriesScreen() {
  const router = useRouter();
  return (
    <View style={commonStyles.screen}>
      <Text style={commonStyles.subtitle}>Wybierz temat, który chcesz dziś odkrywać.</Text>
      <FlatList
        data={contentCatalog.getCategories()}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable style={commonStyles.card} onPress={() => router.push({ pathname: '/boards', params: { categoryId: item.id } })}>
            <Text style={{ fontSize: 32 }}>{item.icon}</Text>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 8 }}>{item.name}</Text>
            <Text style={{ color: colors.muted, marginTop: 5 }}>{item.description}</Text>
          </Pressable>
        )}
      />
      <Pressable onPress={() => router.push('/profile')}>
        <Text style={{ color: colors.primary, fontWeight: '700', paddingVertical: 14, textAlign: 'center' }}>Mój profil</Text>
      </Pressable>
    </View>
  );
}
