import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { brassColors, brassStyles, getBrassPalette, type BrassPalette } from '../config/theme';

export type BottomNavigationSection = 'profile' | 'settings';

type Props = {
  activeSection?: BottomNavigationSection;
  onSelect: (section: BottomNavigationSection) => void;
  categoryId?: string;
};

const items = [
  { section: 'profile', label: 'Profil' },
  { section: 'settings', label: 'Ustawienia gry' },
] as const;

const itemMinHeight = 54;
export const bottomNavigationBarMinHeight = itemMinHeight + 2 * brassStyles.frame.borderWidth;
const paletteTransitionDuration = 180;

function interpolateColor(from: string, to: string, progress: number) {
  const fromRgb = Number.parseInt(from.slice(1), 16);
  const toRgb = Number.parseInt(to.slice(1), 16);
  const channels = [16, 8, 0].map((shift) => {
    const start = (fromRgb >> shift) & 255;
    const end = (toRgb >> shift) & 255;
    return Math.round(start + (end - start) * progress).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
}

function useDisplayedPalette(target: BrassPalette) {
  const [palette, setPalette] = useState(target);
  const displayedPalette = useRef(target);

  useEffect(() => {
    // Kolejna zmiana palety zaczyna się od kolorów widocznych w chwili przerwania animacji.
    const source = displayedPalette.current;
    if (source === target) return;

    let startTime: number | undefined;
    function updatePalette(timestamp: number) {
      startTime ??= timestamp;
      const progress = Math.min((timestamp - startTime) / paletteTransitionDuration, 1);
      const nextPalette: BrassPalette = progress === 1 ? target : {
        ...target,
        surface: [
          interpolateColor(source.surface[0], target.surface[0], progress),
          interpolateColor(source.surface[1], target.surface[1], progress),
          interpolateColor(source.surface[2], target.surface[2], progress),
        ],
        frame: interpolateColor(source.frame, target.frame, progress),
        highlight: interpolateColor(source.highlight, target.highlight, progress),
      };
      displayedPalette.current = nextPalette;
      setPalette(nextPalette);
      if (progress < 1) frame = requestAnimationFrame(updatePalette);
    }

    let frame = requestAnimationFrame(updatePalette);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return palette;
}

// Każda oś wyznacza parę przeciwległych zębów koła.
const gearToothAngles = ['0deg', '45deg', '90deg', '135deg'] as const;

function NavigationIcon({ section, color }: { section: BottomNavigationSection; color: string }) {
  const fill = { backgroundColor: color };
  return (
    <View aria-hidden style={styles.icon}>
      {section === 'profile' ? (
        <>
          <View style={[styles.profileHead, fill]} />
          <View style={[styles.profileShoulders, fill]} />
        </>
      ) : (
        <>
          {gearToothAngles.map((angle) => (
            <View key={angle} style={[styles.gearTeeth, { transform: [{ rotate: angle }] }]}>
              <View style={[styles.gearTooth, fill]} />
              <View style={[styles.gearTooth, fill]} />
            </View>
          ))}
          <View style={[styles.gearRing, { borderColor: color }]} />
        </>
      )}
    </View>
  );
}

function NavigationButton({ section, label, selected, iconColor, onPress }: {
  section: BottomNavigationSection;
  label: string;
  selected: boolean;
  iconColor: string;
  onPress: () => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));

  function animateScale(toValue: number, duration: number) {
    Animated.timing(scale, {
      toValue,
      duration,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    }).start();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={() => animateScale(0.90, 80)}
      onPressOut={() => animateScale(1, 140)}
      style={styles.item}
    >
      {selected && (
        <LinearGradient
          pointerEvents="none"
          colors={brassColors.bottomNavigationSelectedGradient}
          style={[
            styles.selectionGradient,
            section === 'profile' ? styles.profileGradient : styles.settingsGradient,
          ]}
        />
      )}
      <Animated.View style={[styles.itemContent, { transform: [{ scale }] }]}>
        <NavigationIcon section={section} color={iconColor} />
        <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function BottomNavigationBar({ activeSection, onSelect, categoryId }: Props) {
  const palette = useDisplayedPalette(getBrassPalette(categoryId));

  return (
    <View style={styles.bar}>
      <View style={[styles.frame, brassStyles.frame, { borderColor: palette.frame, borderTopColor: palette.highlight }]}>
        <LinearGradient
          pointerEvents="none"
          colors={palette.surface}
          style={StyleSheet.absoluteFill}
        />
        {items.map(({ section, label }) => (
          <NavigationButton
            key={section}
            section={section}
            label={label}
            selected={section === activeSection}
            iconColor={palette.highlight}
            onPress={() => onSelect(section)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 328,
    borderRadius: 16,
    boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.44)',
  },
  frame: {
    flexDirection: 'row',
    borderRadius: 16,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: itemMinHeight,
    paddingHorizontal: 6,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  itemContent: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectionGradient: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  profileGradient: {
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  settingsGradient: {
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  icon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHead: { width: 7, height: 8, borderRadius: 4 },
  profileShoulders: {
    width: 15,
    height: 7,
    marginTop: 1,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  gearTeeth: {
    position: 'absolute',
    height: 18,
    justifyContent: 'space-between',
  },
  gearTooth: { width: 4, height: 4, borderRadius: 1 },
  gearRing: { width: 14, height: 14, borderRadius: 7, borderWidth: 4 },
  label: {
    flexShrink: 1,
    color: brassColors.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  selectedLabel: { color: brassColors.highlightedText },
});
