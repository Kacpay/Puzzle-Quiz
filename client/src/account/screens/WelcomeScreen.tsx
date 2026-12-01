import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EntryButton, EntryScreenLayout } from '../components/EntryScreenLayout';
import { useEnterGuest } from '../useEnterGuest';

export function WelcomeScreen() {
  const router = useRouter();
  const openCategoriesAsGuest = useEnterGuest();

  // EntryScreenLayout.tsx odpowiada za logo i położenie panelu powitania.
  return (
    <EntryScreenLayout>
      <View style={styles.actions}>
        <EntryButton label="Rozpocznij" onPress={() => router.push('/auth')} />
        <EntryButton
          label="Przeglądaj jako gość"
          outlined
          onPress={openCategoriesAsGuest}
        />
      </View>
    </EntryScreenLayout>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 20, paddingBottom: 5 },
});
