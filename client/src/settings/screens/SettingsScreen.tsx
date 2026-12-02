import { ScrollView, Text, View } from 'react-native';

import { commonStyles, libraryStyles } from '../../config/theme';

export function SettingsScreen() {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
      <Text style={[commonStyles.title, libraryStyles.text]}>Ustawienia gry</Text>
      <View style={[commonStyles.card, libraryStyles.cardFill, libraryStyles.cardFrame]}>
        <Text style={[libraryStyles.muted, { fontSize: 16, lineHeight: 24 }]}>
          Opcje ustawień gry będą dostępne w kolejnych wersjach aplikacji.
        </Text>
      </View>
    </ScrollView>
  );
}
