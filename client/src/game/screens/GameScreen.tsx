import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '../../account/SessionProvider';
import { getBoardAvailability } from '../../catalog/boardAvailability';
import { colors, commonStyles, getBrassPalette } from '../../config/theme';
import { contentCatalog } from '../../content/catalog';
import { usePlayerProgress } from '../../progress/usePlayerProgress';
import {
  answerFeedbackMs, puzzlePlacementFeedbackMs, successBoardCenter, successPresentationMs, successTransitionMs,
} from '../../config/gameConfig';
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
import { calculateBoardSize, screenGap, screenHorizontalPadding, screenVerticalPadding } from './gameScreenLayout';

export function GameScreen() {
  const { boardId } = useLocalSearchParams<{ boardId: string }>();
  const { session, isGuest } = useSession();
  const router = useRouter();
  const { progress, errorMessage, retry } = usePlayerProgress();
  const board = contentCatalog.getBoardById(boardId);
  const availability = board && getBoardAvailability(board.categoryId, progress).get(board.id);
  const palette = getBrassPalette(board?.categoryId);

  // GameView rozpoczyna rozgrywkę dopiero po potwierdzeniu dostępności planszy dla bieżącego gracza.
  if (availability === 'available' || availability === 'completed') {
    return <GameView key={JSON.stringify([boardId, session?.userId, isGuest])} boardId={boardId} />;
  }

  return (
    <SafeAreaView style={[commonStyles.screenContent, { justifyContent: 'center' }]}>
      {!board ? <Text style={commonStyles.title}>Nie znaleziono planszy.</Text> :
        availability === 'locked' ? <Text style={commonStyles.title}>Plansza zablokowana.</Text> :
        errorMessage ? (
          <>
            <Text style={commonStyles.subtitle}>{errorMessage}</Text>
            <PrimaryButton label="Ponów odczyt" palette={palette} onPress={retry} />
          </>
        ) : <ActivityIndicator color={palette.highlight} />}
      <PrimaryButton
        label={board ? 'Wybierz planszę' : 'Wybierz kategorię'}
        palette={palette}
        onPress={() => {
          if (board) router.dismissTo({ pathname: '/boards', params: { categoryId: board.categoryId } });
          else router.dismissTo('/categories');
        }}
      />
    </SafeAreaView>
  );
}

function GameView({ boardId }: { boardId: string }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const {
    board, session, questions, expandedQuestionId, feedback, answerFeedback, result, totalPieces, trayPieceOrder, maxErrors,
    saveState, toggleQuestion, answer, placePiece, retrySave, isCurrentPlayer,
  } = useGameSession(boardId);
  // usePuzzleDrag przekazuje identyfikatory puzzla i pola do placePiece z useGameSession.
  const drag = usePuzzleDrag(placePiece);
  const dragging = drag.pieceId !== undefined;
  const navigated = useRef(false);
  const [exitConfirmation, setExitConfirmation] = useState(false);
  const [exitApproved, setExitApproved] = useState(false);
  const [screenHeight, setScreenHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(44);
  const [boardCenter, setBoardCenter] = useState<number>();
  const [presentationProgress] = useState(() => new Animated.Value(0));
  const [boardSettled, setBoardSettled] = useState(false);
  const [presentationComplete, setPresentationComplete] = useState(false);
  const success = result?.isSuccess === true;
  const canPresentSuccess = success && !dragging && screenHeight > 0 && boardCenter !== undefined;
  const theme = getGameTheme(board?.categoryId);
  const usableHeight = screenHeight || height - insets.top - insets.bottom;
  const boardSize = calculateBoardSize({ width, usableHeight, headerHeight, insets });
  const gameWidth = { width: boardSize };
  const boardShift = presentationProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, screenHeight * successBoardCenter - (boardCenter ?? 0)],
  });
  const controlsOpacity = presentationProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  useFocusEffect(useCallback(() => {
    if (!canPresentSuccess || boardSettled || !isCurrentPlayer()) return;
    presentationProgress.setValue(0);
    const transition = Animated.timing(presentationProgress, {
      toValue: 1,
      duration: successTransitionMs,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    transition.start(({ finished }) => {
      if (finished && !navigated.current && isCurrentPlayer()) setBoardSettled(true);
    });
    return () => transition.stop();
  }, [canPresentSuccess, boardSettled, presentationProgress, isCurrentPlayer]));

  // Czas prezentacji wygranej liczymy od zakończenia animacji przesunięcia układanki.
  useFocusEffect(useCallback(() => {
    if (!boardSettled || presentationComplete || !isCurrentPlayer()) return;
    const timer = setTimeout(() => {
      if (!navigated.current && isCurrentPlayer()) setPresentationComplete(true);
    }, successPresentationMs);
    return () => clearTimeout(timer);
  }, [boardSettled, presentationComplete, isCurrentPlayer]));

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

  const { cancel: cancelDrag } = drag;
  const disablePrevention = usePreventRemove(
    session?.status === 'active' && !exitApproved && isCurrentPlayer(),
    () => requestExit(),
  );

  const exitGame = useCallback(() => {
    if (navigated.current || !isCurrentPlayer()) return;
    navigated.current = true;
    cancelDrag();
    setExitConfirmation(false);
    // SDK 58 wymaga wyłączenia ochrony przed zatwierdzonym przejściem na inną trasę.
    setExitApproved(true);
    disablePrevention();
    if (board) router.dismissTo({ pathname: '/boards', params: { categoryId: board.categoryId } });
    else router.replace('/categories');
  }, [board, cancelDrag, disablePrevention, isCurrentPlayer, router]);

  const requestExit = useCallback(() => {
    if (navigated.current || !isCurrentPlayer()) return;
    if (session?.status === 'active') {
      cancelDrag();
      setExitConfirmation(true);
    } else {
      exitGame();
    }
  }, [cancelDrag, exitGame, isCurrentPlayer, session?.status]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestExit();
      return true;
    });
    return () => subscription.remove();
  }, [requestExit]));

  const pieceIds = Array.from({ length: totalPieces }, (_, index) => index);
  // Identyfikator puzzla wybiera ten sam obraz w panelu, na układance i pod palcem.
  const pieceImages = board?.pieceImages;
  // Wyczerpanie pytań podczas próby nie blokuje dalszego ręcznego układania.
  const hasPlayableContent = board && session && (session.availableQuestions.length > 0 || session.revealedPieces > 0);
  const showActivityPanel = !boardSettled && (success || session?.status === 'active' || !!feedback || dragging);
  const isActivityDisabled = dragging || !!feedback || session?.status !== 'active';
  const isBoardHighlighted = boardSettled && !presentationComplete;
  const showSaveError = success && presentationComplete && saveState.status === 'error';
  const showSavingMessage = success && presentationComplete && saveState.status === 'saving';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View
        ref={drag.rootRef}
        collapsable={false}
        onLayout={({ nativeEvent }) => setScreenHeight(nativeEvent.layout.height)}
        style={styles.screen}
      >
        <Animated.View
          onLayout={({ nativeEvent }) => setHeaderHeight(nativeEvent.layout.height)}
          pointerEvents={success ? 'none' : 'auto'}
          accessibilityElementsHidden={boardSettled}
          importantForAccessibility={boardSettled ? 'no-hide-descendants' : 'auto'}
          style={[styles.gameWidth, boardSize > 0 && gameWidth, { opacity: controlsOpacity }]}
        >
          <GameHeader
            title={board?.name ?? 'Rozgrywka'}
            score={session?.score}
            attemptsLeft={session ? Math.max(0, maxErrors - session.errors) : undefined}
            theme={theme}
            onBack={requestExit}
          />
        </Animated.View>
        {hasPlayableContent ? (
          <>
            <Animated.View
              onLayout={({ nativeEvent: { layout } }) => setBoardCenter(layout.y + layout.height / 2)}
              style={{ zIndex: 1, transform: [{ translateY: boardShift }] }}
            >
              <PuzzleBoard
                grid={board.grid}
                pieceIds={pieceIds}
                pieceImages={pieceImages}
                revealedPieceIds={session.revealedPieceIds}
                flashPieceIds={feedback?.revealedPieceIds}
                flashDuration={feedback?.kind === 'placement' ? puzzlePlacementFeedbackMs : answerFeedbackMs}
                highlighted={isBoardHighlighted}
                registerField={drag.registerField}
                size={boardSize}
                theme={theme}
              />
            </Animated.View>
            {showActivityPanel && (
              <Animated.View
                pointerEvents={success ? 'none' : 'auto'}
                style={[styles.gameWidth, styles.activity, gameWidth, { opacity: controlsOpacity }]}
              >
                <ActivityPanel
                  theme={theme}
                  interactionLocked={dragging || success}
                  quiz={
                    questions.length > 0 ? <QuizPanel
                      questions={questions}
                      expandedQuestionId={expandedQuestionId}
                      onToggleQuestion={(questionId) => { if (!drag.isActive()) toggleQuestion(questionId); }}
                      // QuizPanel przekazuje identyfikatory pytania i opcji do answer z useGameSession.
                      onAnswer={(questionId, optionId) => { if (!drag.isActive()) answer(questionId, optionId); }}
                      theme={theme}
                      feedback={answerFeedback}
                      disabled={isActivityDisabled}
                    /> : (
                      <Text style={styles.hint}>Wszystkie pytania z tej próby zostały wykorzystane. Przejdź do panelu Puzzle i ułóż pozostałe fragmenty.</Text>
                    )
                  }
                  puzzles={
                    <PuzzleTray
                      pieceIds={trayPieceOrder.filter((pieceId) => !session.revealedPieceIds.includes(pieceId))}
                      pieceImages={pieceImages}
                      theme={theme}
                      hiddenPieceId={drag.overlay ? drag.pieceId : undefined}
                      disabled={isActivityDisabled}
                      onStart={drag.start}
                      onMove={drag.move}
                      onRelease={drag.release}
                      onCancel={drag.cancel}
                    />
                  }
                />
              </Animated.View>
            )}
            {showSaveError && (
              <View style={[styles.gameWidth, styles.saveError, gameWidth]}>
                <Text style={styles.errorTitle}>Nie udało się zapisać postępu na urządzeniu.</Text>
                <Text style={styles.hint}>{saveState.message}</Text>
                <PrimaryButton label="Ponów zapis" onPress={retrySave} palette={theme.buttons} />
              </View>
            )}
            {showSavingMessage && (
              <Text style={[styles.gameWidth, styles.saveError, styles.hint, gameWidth]}>Zapisywanie postępu…</Text>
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
            <PuzzlePiece pieceId={drag.pieceId} image={pieceImages?.[drag.pieceId]} theme={theme} />
          </Animated.View>
        )}
      </View>
      <Modal
        visible={exitConfirmation}
        transparent
        animationType="fade"
        onRequestClose={() => setExitConfirmation(false)}
      >
        <View style={styles.dialogBackdrop}>
          <View accessibilityViewIsModal style={styles.dialog}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>Opuścić rozgrywkę?</Text>
            <Text style={styles.dialogMessage}>Jeśli wyjdziesz, utracisz postęp bieżącej próby.</Text>
            <View style={styles.dialogActions}>
              <PrimaryButton label="Zostań" variant="secondary" onPress={() => setExitConfirmation(false)} palette={theme.buttons} />
              <PrimaryButton label="Wyjdź" onPress={exitGame} palette={theme.buttons} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: screenHorizontalPadding, paddingVertical: screenVerticalPadding, gap: screenGap },
  gameWidth: { alignSelf: 'center' },
  activity: { flex: 1, minHeight: 0 },
  dragOverlay: { position: 'absolute', left: 0, top: 0, zIndex: 2, elevation: 6 },
  saveError: { position: 'absolute', bottom: 8, gap: 6, zIndex: 2 },
  errorTitle: { color: colors.danger },
  hint: { color: colors.muted, fontSize: 13 },
  dialogBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  dialog: { alignSelf: 'center', width: '100%', maxWidth: 400, padding: 20, gap: 12, borderRadius: 16, backgroundColor: colors.surface },
  dialogTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  dialogMessage: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  dialogActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
