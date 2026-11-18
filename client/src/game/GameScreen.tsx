import { useEffect, useRef } from 'react';
import { Alert, Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '../account/SessionProvider';
import { colors, commonStyles } from '../config/theme';
import { answerFeedbackMs, puzzlePlacementFeedbackMs } from '../config/gameConfig';
import { PrimaryButton } from '../components/PrimaryButton';
import { ActivityPanel } from './ActivityPanel';
import { GameHeader } from './GameHeader';
import { PuzzleBoard } from './PuzzleBoard';
import { PuzzlePiece } from './PuzzlePiece';
import { PuzzleTray } from './PuzzleTray';
import { QuizPanel } from './QuizPanel';
import { getGameTheme } from './gameTheme';
import { useGameSession } from './useGameSession';
import { usePuzzleDrag } from './usePuzzleDrag';

const screenPadding = 16;

export function GameScreen() {
  const { boardId } = useLocalSearchParams<{ boardId: string }>();
  const { session, isGuest } = useSession();
  return <GameView key={JSON.stringify([boardId, session?.userId, isGuest])} boardId={boardId} />;
}

function GameView({ boardId }: { boardId: string }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    board, session, question, feedback, answerFeedback, result, totalPieces, maxErrors,
    saveState, answer, placePiece, retrySave,
  } = useGameSession(boardId);
  const drag = usePuzzleDrag(placePiece);
  const dragging = drag.pieceId !== undefined;
  const navigated = useRef(false);
  const theme = getGameTheme(board?.categoryId);
  const boardSize = Math.min(
    width - insets.left - insets.right - 2 * screenPadding,
    (height - insets.top - insets.bottom) * 0.44,
    360,
  );

  useEffect(() => {
    if (!result || feedback || dragging || navigated.current) return;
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
  }, [dragging, feedback, result, saveState.status, router]);

  function goBack() {
    drag.cancel();
    if (router.canGoBack()) router.back();
    else if (board) router.replace({ pathname: '/boards', params: { categoryId: board.categoryId } });
    else router.replace('/categories');
  }

  const pieceIds = Array.from({ length: totalPieces }, (_, index) => index);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View ref={drag.rootRef} collapsable={false} style={styles.screen}>
        <GameHeader
          title={board?.name ?? 'Rozgrywka'}
          score={session?.score}
          attemptsLeft={session ? Math.max(0, maxErrors - session.errors) : undefined}
          theme={theme}
          onBack={goBack}
        />
        {board && session && question ? (
          <>
            <PuzzleBoard
              grid={board.grid}
              pieceIds={pieceIds}
              revealedPieceIds={session.revealedPieceIds}
              flashPieceId={feedback?.revealedPieceId}
              flashDuration={feedback?.kind === 'placement' ? puzzlePlacementFeedbackMs : answerFeedbackMs}
              registerField={drag.registerField}
              size={boardSize}
              theme={theme}
            />
            {session.status === 'active' || feedback || dragging ? (
              <ActivityPanel
                theme={theme}
                interactionLocked={dragging}
                quiz={
                  <QuizPanel
                    question={question}
                    onAnswer={(option) => { if (!drag.isActive()) answer(option); }}
                    theme={theme}
                    feedback={answerFeedback}
                    disabled={dragging || !!feedback || session.status !== 'active'}
                  />
                }
                puzzles={
                  <PuzzleTray
                    pieceIds={pieceIds.filter((pieceId) => !session.revealedPieceIds.includes(pieceId))}
                    theme={theme}
                    hiddenPieceId={drag.overlay ? drag.pieceId : undefined}
                    disabled={dragging || !!feedback || session.status !== 'active'}
                    onStart={drag.start}
                    onMove={drag.move}
                    onRelease={drag.release}
                    onCancel={drag.cancel}
                  />
                }
              />
            ) : (
              <ActivityPanel
                theme={theme}
                notice={saveState.status === 'error' ? (
                  <View style={styles.saveError}>
                    <Text style={styles.errorTitle}>Nie udało się zapisać postępu na urządzeniu.</Text>
                    <Text style={styles.hint}>{saveState.message}</Text>
                    <PrimaryButton label="Ponów zapis" onPress={retrySave} />
                  </View>
                ) : (
                  <Text style={styles.hint}>
                    {session.status === 'success' ? 'Zapisywanie postępu…' : 'Przechodzenie do wyniku…'}
                  </Text>
                )}
              />
            )}
          </>
        ) : (
          <Text style={commonStyles.subtitle}>
            Ta plansza nie ma jeszcze kompletnej lokalnej treści.
          </Text>
        )}
        {drag.pieceId !== undefined && drag.overlay && (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.dragOverlay, drag.overlay, { transform: drag.overlayTransform }]}
          >
            <PuzzlePiece pieceId={drag.pieceId} theme={theme} />
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  screen: { flex: 1, padding: screenPadding, gap: 12 },
  dragOverlay: { position: 'absolute', left: 0, top: 0, zIndex: 1, elevation: 6 },
  saveError: { gap: 6 },
  errorTitle: { color: colors.danger },
  hint: { color: colors.muted, fontSize: 13 },
});
