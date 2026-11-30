import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EntryButton, EntryScreenLayout } from '../components/EntryScreenLayout';
import { useSession } from '../SessionProvider';

export function WelcomeScreen() {
  const router = useRouter();
  const { enterGuest, access } = useSession();
  const [isEnteringGuest, setIsEnteringGuest] = useState(false);
  useEffect(() => {
    if (isEnteringGuest && access.main) {
      setIsEnteringGuest(false);
      router.push('/categories');
    }
  }, [isEnteringGuest, access.main, router]);
  // EntryScreenLayout.tsx odpowiada za tapetę, logo i położenie panelu powitania.
  return (
    <EntryScreenLayout>
      <View style={styles.actions}>
        <EntryButton label="Rozpocznij" onPress={() => router.push('/auth')} />
        <EntryButton
          label="Przeglądaj jako gość"
          outlined
          onPress={() => { enterGuest(); setIsEnteringGuest(true); }}
        />
      </View>
    </EntryScreenLayout>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 20, paddingBottom: 5 },
});
