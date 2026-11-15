import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { PrimaryButton } from '../../components/PrimaryButton';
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
  return (
    <View style={[commonStyles.screen, styles.container]}>
      <Text style={styles.logo}>PuzzleQuiz</Text>
      <Text style={commonStyles.title}>Nauka, która odkrywa świat.</Text>
      <Text style={commonStyles.subtitle}>
        Odpowiadaj na pytania, zdobywaj punkty i odsłaniaj kolejne fragmenty ilustracji.
      </Text>
      <PrimaryButton label="Rozpocznij" onPress={() => router.push('/auth')} />
      <PrimaryButton label="Przeglądaj jako gość" variant="ghost" onPress={() => { enterGuest(); setIsEnteringGuest(true); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  logo: { color: colors.primary, fontSize: 15, fontWeight: '900', letterSpacing: 3, marginBottom: 18 },
});
