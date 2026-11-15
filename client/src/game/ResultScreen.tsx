import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { colors, commonStyles } from '../config/theme';
import { contentCatalog } from '../content/catalog';
import { PrimaryButton } from '../components/PrimaryButton';

export function ResultScreen() {
  const router = useRouter();
  const { boardId, success: successParam, score: scoreParam } = useLocalSearchParams<{
    boardId: string;
    success: string;
    score: string;
  }>();
  const board = contentCatalog.getBoardById(boardId);
  const success = successParam === 'true';
  const score = Number(scoreParam);
  return (
    <View style={[commonStyles.screen, { justifyContent: 'center' }]}>
      <Text style={{ fontSize: 56, textAlign: 'center' }}>{success ? '🎉' : '💡'}</Text>
      <Text style={[commonStyles.title, { textAlign: 'center' }]}>{success ? 'Plansza ukończona!' : 'Spróbuj ponownie'}</Text>
      <Text style={[commonStyles.subtitle, { textAlign: 'center' }]}>
        {success ? `Zdobywasz ${score} punktów.` : 'Ta próba nie zostaje zapisana. Wiedza rośnie z każdą próbą.'}
      </Text>
      <PrimaryButton label="Wybierz kolejną planszę" onPress={() => router.replace('/categories')} />
      <PrimaryButton label="Zobacz profil" variant="ghost" onPress={() => router.push('/profile')} />
      <Text style={{ color: colors.muted, marginTop: 20, textAlign: 'center' }}>Plansza: {board?.name ?? boardId}</Text>
    </View>
  );
}
