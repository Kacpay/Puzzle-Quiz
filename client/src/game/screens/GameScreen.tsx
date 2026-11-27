import { useCallback, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '../../account/SessionProvider';
import { colors, commonStyles } from '../../config/theme';
import { answerFeedbackMs, puzzlePlacementFeedbackMs, successPresentationMs } from '../../config/gameConfig';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ActivityPanel } from '../components/ActivityPanel';
import { GameHeader } from '../components/GameHeader';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { PuzzlePiece } from '../components/PuzzlePiece';
import { PuzzleTray } from '../components/PuzzleTray';
import { QuizPanel } from '../components/QuizPanel';
import { getGameTheme } from '../gameTheme';
import { useGameSession } from '../useGameSession';
import { usePuzzleDrag } from '../usePuzzleDrag';

const screenPadding = 16;

export function GameScreen() {
  const { boardId } = useLocalSearchParams<{ boardId: string }>();
  const { session, isGuest } = useSession();
  // Zmiana planszy lub tożsamości gracza tworzy nowy widok i resetuje stan rozgrywki.
  return <GameView key={JSON.stringify([boardId, session?.userId, isGuest])} boardId={boardId} />;
}

function GameView({ boardId }: { boardId: string }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    board, session, question, feedback, answerFeedback, result, totalPieces, maxErrors,
    saveState, answer, placePiece, retrySave, isCurrentPlayer,
  } = useGameSession(boardId);
  const drag = usePuzzleDrag(placePiece);
  const dragging = drag.pieceId !== undefined;
  const navigated = useRef(false);
  const [presentationComplete, setPresentationComplete] = useState(false);
  const success = result?.isSuccess === true;
  const theme = getGameTheme(board?.categoryId);
  const boardSize = Math.min(
    width - insets.left - insets.right - 2 * screenPadding,
    (height - insets.top - insets.bottom) * 0.44,
    360,
  );

  useFocusEffect(useCallback(() => {
    if (!success || presentationComplete || !isCurrentPlayer()) return;
    const timer = setTimeout(() => {
      if (!navigated.current && isCurrentPlayer()) setPresentationComplete(true);
    }, successPresentationMs);
    return () => clearTimeout(timer);
  }, [success, presentationComplete, isCurrentPlayer]));

  // Po wygranej czekamy na prezentację planszy i zapis lokalny, a po przegranej na zniknięcie informacji o błędzie.
  useFocusEffect(useCallback(() => {
    if (!result || dragging || navigated.current || !isCurrentPlayer()) return;
    if (result.isSuccess && (!presentationComplete || saveState.status !== 'saved')) return;
    if (!result.isSuccess && feedback) return;
    navigated.current = true;
    router.replace({
      pathname: '/result',
      params: { boardId: result.boardId, success: String(result.isSuccess), score: String(result.score) },
    });
  }, [dragging, feedback, result, presentationComplete, saveState.status, router, isCurrentPlayer]));

  function goBack() {
    if (navigated.current) return;
    navigated.current = true;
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
            <View style={success && styles.centeredBoard}>
              <PuzzleBoard
                grid={board.grid}
                pieceIds={pieceIds}
                revealedPieceIds={session.revealedPieceIds}
                flashPieceId={feedback?.revealedPieceId}
                flashDuration={feedback?.kind === 'placement' ? puzzlePlacementFeedbackMs : answerFeedbackMs}
                highlighted={success && !presentationComplete}
                registerField={drag.registerField}
                size={boardSize}
                theme={theme}
              />
            </View>
            {!success && (session.status === 'active' || feedback || dragging) && (
              <ActivityPanel
                theme={theme}
                interactionLocked={dragging}
                quiz={
                  <QuizPanel
                    question={question}
                    // Identyfikator opcji trafia do answer z useGameSession, gdy gracz nie przeciąga puzzla.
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
            )}
            {success && presentationComplete && saveState.status === 'error' && (
              <View style={styles.saveError}>
                <Text style={styles.errorTitle}>Nie udało się zapisać postępu na urządzeniu.</Text>
                <Text style={styles.hint}>{saveState.message}</Text>
                <PrimaryButton label="Ponów zapis" onPress={retrySave} />
              </View>
            )}
            {success && presentationComplete && saveState.status === 'saving' && (
              <Text style={styles.hint}>Zapisywanie postępu…</Text>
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
  centeredBoard: { flex: 1, justifyContent: 'center' },
  dragOverlay: { position: 'absolute', left: 0, top: 0, zIndex: 1, elevation: 6 },
  saveError: { gap: 6 },
  errorTitle: { color: colors.danger },
  hint: { color: colors.muted, fontSize: 13 },
});
