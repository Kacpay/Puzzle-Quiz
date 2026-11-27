import { ScrollView, Text, View } from 'react-native';

import { colors, commonStyles } from '../../config/theme';

export function SettingsScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 24 }}>
      <Text style={commonStyles.title}>Ustawienia gry</Text>
      <View style={commonStyles.card}>
        <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 24 }}>
          Opcje ustawień gry będą dostępne w kolejnych wersjach aplikacji.
        </Text>
      </View>
    </ScrollView>
  );
}
