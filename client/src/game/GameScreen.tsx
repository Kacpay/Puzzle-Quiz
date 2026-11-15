import { useEffect, useRef } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { colors, commonStyles } from '../config/theme';
import { useGameSession } from './useGameSession';
import { PrimaryButton } from '../components/PrimaryButton';

export function GameScreen() {
  const { boardId } = useLocalSearchParams<{ boardId: string }>();
  return <GameView key={boardId} boardId={boardId} />;
}

function GameView({ boardId }: { boardId: string }) {
  const router = useRouter();
  const { board, session, question, result, totalPieces, maxErrors, saveState, answer, retrySave } = useGameSession(boardId);
  const navigated = useRef(false);

  useEffect(() => {
    if (!result || navigated.current) return;
    if (result.isSuccess && saveState.status !== 'saved' && saveState.status !== 'sync-pending') return;
    navigated.current = true;
    if (saveState.status === 'sync-pending') {
      Alert.alert(
        'Postęp zapisany lokalnie',
        'Nie udało się zsynchronizować wyniku z serwerem. Spróbujemy ponownie przy następnym otwarciu profilu.',
      );
    }
    router.replace({
      pathname: '/result',
      params: { boardId: result.boardId, success: String(result.isSuccess), score: String(result.score) },
    });
  }, [result, saveState.status, router]);

  if (!board || !session || !question) {
    return (
      <View style={commonStyles.screen}>
        <Text style={commonStyles.title}>Brak pytań</Text>
        <Text style={commonStyles.subtitle}>Ta plansza nie ma jeszcze kompletnej lokalnej treści.</Text>
      </View>
    );
  }

  return (
    <View style={commonStyles.screen}>
      <Text style={commonStyles.title}>{board.name}</Text>
      <View style={styles.puzzle}>
        <Text style={styles.puzzleEmoji}>🧩</Text>
        <Text style={{ color: colors.text }}>Odsłonięte elementy: {session.revealedPieces}/{totalPieces}</Text>
        <Text style={{ color: colors.muted, marginTop: 6 }}>Błędy: {session.errors}/{maxErrors}</Text>
      </View>
      {session.status === 'active' && <View style={commonStyles.card}>
        <Text style={styles.label}>QUIZ</Text>
        <Text style={styles.question}>{question.text}</Text>
        {question.type === 'matching' ? (
          <PrimaryButton
            label="Sprawdź dopasowanie"
            variant="ghost"
            onPress={() => answer(question.pairs.map((pair) => ({ left: pair.left, right: pair.right })))}
          />
        ) : (
          question.options.map((option) => (
            <PrimaryButton key={option.id} label={option.label} variant="ghost" onPress={() => answer(option.id)} />
          ))
        )}
      </View>}
      {saveState.status === 'saving' && <Text style={styles.hint}>Zapisywanie postępu…</Text>}
      {saveState.status === 'error' && (
        <View style={commonStyles.card}>
          <Text style={{ color: colors.danger }}>Nie udało się zapisać postępu na urządzeniu.</Text>
          <Text style={styles.hint}>{saveState.message}</Text>
          <PrimaryButton label="Ponów zapis" onPress={retrySave} />
        </View>
      )}
      <Text style={styles.hint}>Poprawna odpowiedź odsłania jeden losowy element puzzli. Błąd pozwala spróbować ponownie.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  puzzle: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 18, marginBottom: 18, padding: 26 },
  puzzleEmoji: { fontSize: 60, marginBottom: 8 },
  label: { color: colors.primary, fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  question: { color: colors.text, fontSize: 20, fontWeight: '700', marginVertical: 14 },
  hint: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
