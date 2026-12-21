import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrassButton } from '../../components/BrassButton';
import { brassColors } from '../../config/theme';
import { gameStyles, type GameTheme } from '../gameTheme';

const views = ['Quiz', 'Puzzle'] as const;
const swipeCaptureThreshold = 10;
const swipeSwitchThreshold = 45;
const horizontalSwipeRatio = 1.4;
const pageTransitionDurationMs = 200;

type Props = {
  theme: GameTheme;
  interactionLocked?: boolean;
  quiz: ReactNode;
  puzzles: ReactNode;
};

export function ActivityPanel({ theme, quiz, puzzles, interactionLocked }: Props) {
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  // Refy udostępniają aktualną stronę i szerokość funkcjom PanResponder utworzonym podczas inicjalizacji.
  const selectedPageIndexRef = useRef(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const viewportWidthRef = useRef(0);
  const [pagePosition] = useState(() => new Animated.Value(0));
  const activeTransition = useRef<Animated.CompositeAnimation | null>(null);
  const isSwipingRef = useRef(false);

  const animateToPage = useCallback((page: number) => {
    selectedPageIndexRef.current = page;
    setSelectedPageIndex(page);
    const animation = Animated.timing(pagePosition, {
      toValue: page,
      duration: pageTransitionDurationMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
      isInteraction: false,
    });
    activeTransition.current = animation;
    animation.start(() => {
      if (activeTransition.current === animation) activeTransition.current = null;
    });
  }, [pagePosition]);

  useEffect(() => () => pagePosition.stopAnimation(), [pagePosition]);

  const [swipeResponder] = useState(() => {
    let isSwipeRejected = false;
    let capturedDx = 0;
    let capturedDy = 0;

    function followFinger(dx: number) {
      if (isSwipeRejected) return;
      const page = selectedPageIndexRef.current - (capturedDx + dx) / viewportWidthRef.current;
      pagePosition.setValue(Math.max(0, Math.min(1, page)));
    }

    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (_, { numberActiveTouches }) => {
        isSwipeRejected = numberActiveTouches !== 1;
        return false;
      },
      onMoveShouldSetPanResponderCapture: (_, { dx, dy, numberActiveTouches }) => {
        if (isSwipeRejected || numberActiveTouches !== 1 || !viewportWidthRef.current || activeTransition.current) return false;
        const horizontal = Math.abs(dx);
        const vertical = Math.abs(dy);
        if (Math.max(horizontal, vertical) < swipeCaptureThreshold) return false;
        if (horizontal < vertical * horizontalSwipeRatio) {
          isSwipeRejected = true;
          return false;
        }
        capturedDx = dx;
        capturedDy = dy;
        return true;
      },
      onPanResponderGrant: () => {
        isSwipingRef.current = true;
        // PanResponder zeruje przesunięcie przy przejęciu gestu, więc zachowujemy wcześniejszy ruch palca.
        followFinger(0);
      },
      onPanResponderStart: (_, { numberActiveTouches }) => {
        if (numberActiveTouches > 1) isSwipeRejected = true;
      },
      onPanResponderMove: (_, { dx }) => followFinger(dx),
      onPanResponderRelease: (_, { dx, dy }) => {
        isSwipingRef.current = false;
        const horizontal = capturedDx + dx;
        const vertical = capturedDy + dy;
        const passedSwitchThreshold = Math.abs(horizontal) >= swipeSwitchThreshold;
        const isHorizontalSwipe = Math.abs(horizontal) >= Math.abs(vertical) * horizontalSwipeRatio;
        const shouldSwitchPage = !isSwipeRejected && passedSwitchThreshold && isHorizontalSwipe;
        animateToPage(shouldSwitchPage ? Number(horizontal < 0) : selectedPageIndexRef.current);
      },
      onPanResponderTerminate: () => {
        isSwipingRef.current = false;
        animateToPage(selectedPageIndexRef.current);
      },
    });
  });

  const translateX = pagePosition.interpolate({ inputRange: [0, 1], outputRange: [0, -viewportWidth] });

  return (
    <View style={styles.activity}>
      <View accessibilityRole="tablist" style={styles.switcher}>
        {views.map((name, index) => {
          const isSelected = selectedPageIndex === index;
          return (
            <View key={name} style={styles.tabTouchArea}>
              <BrassButton
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected, disabled: interactionLocked }}
                disabled={interactionLocked}
                hitSlop={5}
                onPress={() => { if (!isSwipingRef.current && selectedPageIndexRef.current !== index) animateToPage(index); }}
                palette={theme.buttons}
                emphasized={isSelected}
                style={styles.tab}
              >
                <Text style={[styles.label, isSelected && styles.selectedLabel]}>{name}</Text>
              </BrassButton>
            </View>
          );
        })}
      </View>
      <View
        {...(!interactionLocked ? swipeResponder.panHandlers : undefined)}
        style={[gameStyles.glass, styles.activity, { backgroundColor: theme.glass, borderColor: theme.border }]}
      >
        <View
          onLayout={({ nativeEvent: { layout } }) => {
            viewportWidthRef.current = layout.width;
            setViewportWidth(layout.width);
          }}
          style={styles.activity}
        >
          <Animated.View style={[styles.track, { transform: [{ translateX }] }]}>
            {[quiz, puzzles].map((content, index) => (
              <View
                key={views[index]}
                pointerEvents={index === selectedPageIndex ? 'auto' : 'none'}
                accessibilityElementsHidden={index !== selectedPageIndex}
                importantForAccessibility={index === selectedPageIndex ? 'auto' : 'no-hide-descendants'}
                style={styles.activity}
              >
                <ScrollView
                  directionalLockEnabled
                  scrollEnabled={!interactionLocked && index === selectedPageIndex}
                  style={styles.activity}
                  contentContainerStyle={styles.content}
                >
                  {content}
                </ScrollView>
              </View>
            ))}
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  activity: { flex: 1, minHeight: 0 },
  switcher: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  tabTouchArea: { flex: 1, minHeight: 44, justifyContent: 'center' },
  tab: { minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  label: { color: brassColors.text, fontSize: 15, fontWeight: '700' },
  selectedLabel: { color: brassColors.highlightedText },
  track: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '200%', flexDirection: 'row' },
  content: { padding: 14 },
});
