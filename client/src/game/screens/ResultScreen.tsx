import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { colors, commonStyles } from '../../config/theme';
import { getCategoryBackground } from '../../config/screenBackgrounds';
import { contentCatalog } from '../../content/catalog';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ScreenBackground } from '../../components/ScreenBackground';

export function ResultScreen() {
  const router = useRouter();
  // GameScreen przekazuje wynik próby w parametrach trasy, również po przegranej.
  const { boardId, success: successParam, score: scoreParam } = useLocalSearchParams<{
    boardId: string;
    success: string;
    score: string;
  }>();
  const board = contentCatalog.getBoardById(boardId);
  const success = successParam === 'true';
  const score = Number(scoreParam);
  return (
    <View style={[commonStyles.screenContent, { justifyContent: 'center' }]}>
      <ScreenBackground background={getCategoryBackground(board?.categoryId)} />
      <Text style={{ fontSize: 56, textAlign: 'center' }}>{success ? '🎉' : '💡'}</Text>
      <Text style={[commonStyles.title, { textAlign: 'center' }]}>{success ? 'Plansza ukończona!' : 'Plansza nieukończona'}</Text>
      <Text style={[commonStyles.subtitle, { textAlign: 'center' }]}>
        {success ? `Zdobywasz ${score} punktów.` : 'Ta próba nie została zapisana.'}
      </Text>
      {board && !success && (
        <PrimaryButton
          label="Spróbuj ponownie"
          onPress={() => router.replace({ pathname: '/game/[boardId]', params: { boardId: board.id } })}
        />
      )}
      {board && (
        <PrimaryButton
          label="Wybierz planszę"
          onPress={() => router.dismissTo({ pathname: '/boards', params: { categoryId: board.categoryId } })}
        />
      )}
      <PrimaryButton label="Wybierz kategorię" variant="ghost" onPress={() => router.dismissTo('/categories')} />
      <Text style={{ color: colors.muted, marginTop: 20, textAlign: 'center' }}>Plansza: {board?.name ?? boardId}</Text>
    </View>
  );
}
