import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrassButton } from '../../components/BrassButton';
import { brassColors } from '../../config/theme';
import { gameStyles, type GameTheme } from '../gameTheme';

const views = ['Quiz', 'Puzzle'] as const;

type Props = { theme: GameTheme; interactionLocked?: boolean } & (
  | { quiz: ReactNode; puzzles: ReactNode; notice?: never }
  | { notice: ReactNode; quiz?: never; puzzles?: never }
);

export function ActivityPanel({ theme, quiz, puzzles, notice, interactionLocked }: Props) {
  const [selected, setSelected] = useState(0);
  const selectedPage = useRef(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const measuredWidth = useRef(0);
  const [position] = useState(() => new Animated.Value(0));
  const settling = useRef<Animated.CompositeAnimation | null>(null);
  const swiping = useRef(false);

  const settleOn = useCallback((page: number) => {
    selectedPage.current = page;
    setSelected(page);
    const animation = Animated.timing(position, {
      toValue: page,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
      isInteraction: false,
    });
    settling.current = animation;
    animation.start(() => {
      if (settling.current === animation) settling.current = null;
    });
  }, [position]);

  useEffect(() => () => position.stopAnimation(), [position]);

  const [swipe] = useState(() => {
    let rejected = false;
    let capturedX = 0;
    let capturedY = 0;

    function followFinger(dx: number) {
      if (rejected) return;
      const page = selectedPage.current - (capturedX + dx) / measuredWidth.current;
      position.setValue(Math.max(0, Math.min(1, page)));
    }

    return PanResponder.create({
      onStartShouldSetPanResponderCapture: (_, { numberActiveTouches }) => {
        rejected = numberActiveTouches !== 1;
        return false;
      },
      onMoveShouldSetPanResponderCapture: (_, { dx, dy, numberActiveTouches }) => {
        if (rejected || numberActiveTouches !== 1 || !measuredWidth.current || settling.current) return false;
        const horizontal = Math.abs(dx);
        const vertical = Math.abs(dy);
        if (Math.max(horizontal, vertical) < 10) return false;
        if (horizontal < vertical * 1.4) {
          rejected = true;
          return false;
        }
        capturedX = dx;
        capturedY = dy;
        return true;
      },
      onPanResponderGrant: () => {
        swiping.current = true;
        // PanResponder zeruje przesunięcie przy przejęciu gestu, więc zachowujemy wcześniejszy ruch palca.
        followFinger(0);
      },
      onPanResponderStart: (_, { numberActiveTouches }) => {
        if (numberActiveTouches > 1) rejected = true;
      },
      onPanResponderMove: (_, { dx }) => followFinger(dx),
      onPanResponderRelease: (_, { dx, dy }) => {
        swiping.current = false;
        const horizontal = capturedX + dx;
        const vertical = capturedY + dy;
        const shouldSwitch = !rejected && Math.abs(horizontal) >= 45 && Math.abs(horizontal) >= Math.abs(vertical) * 1.4;
        settleOn(shouldSwitch ? Number(horizontal < 0) : selectedPage.current);
      },
      onPanResponderTerminate: () => {
        swiping.current = false;
        settleOn(selectedPage.current);
      },
    });
  });

  const translateX = position.interpolate({ inputRange: [0, 1], outputRange: [0, -viewportWidth] });

  return (
    <View style={styles.activity}>
      {notice === undefined && (
        <View accessibilityRole="tablist" style={styles.switcher}>
          {views.map((name, index) => {
            const isSelected = selected === index;
            return (
              <View key={name} style={styles.tabTouchArea}>
                <BrassButton
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected, disabled: interactionLocked }}
                  disabled={interactionLocked}
                  hitSlop={5}
                  onPress={() => { if (!swiping.current && selectedPage.current !== index) settleOn(index); }}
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
      )}
      <View
        {...(notice === undefined && !interactionLocked ? swipe.panHandlers : undefined)}
        style={[gameStyles.glass, styles.activity, { backgroundColor: theme.glass, borderColor: theme.border }]}
      >
        {notice === undefined ? (
          <View
            onLayout={({ nativeEvent: { layout } }) => {
              measuredWidth.current = layout.width;
              setViewportWidth(layout.width);
            }}
            style={styles.activity}
          >
            <Animated.View style={[styles.track, { transform: [{ translateX }] }]}>
              {[quiz, puzzles].map((content, index) => (
                <View
                  key={views[index]}
                  pointerEvents={index === selected ? 'auto' : 'none'}
                  accessibilityElementsHidden={index !== selected}
                  importantForAccessibility={index === selected ? 'auto' : 'no-hide-descendants'}
                  style={styles.activity}
                >
                  <ScrollView
                    directionalLockEnabled
                    scrollEnabled={!interactionLocked && index === selected}
                    style={styles.activity}
                    contentContainerStyle={styles.content}
                  >
                    {content}
                  </ScrollView>
                </View>
              ))}
            </Animated.View>
          </View>
        ) : (
          <ScrollView style={styles.activity} contentContainerStyle={styles.content}>
            {notice}
          </ScrollView>
        )}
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
