import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brassColors, brassStyles, getBrassPalette } from '../config/theme';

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

export function BottomNavigationBar({ activeSection, onSelect, categoryId }: Props) {
  const palette = getBrassPalette(categoryId);

  return (
    <View style={styles.bar}>
      <View style={[styles.frame, brassStyles.frame, { borderColor: palette.frame, borderTopColor: palette.highlight }]}>
        <LinearGradient
          pointerEvents="none"
          colors={palette.surface}
          style={StyleSheet.absoluteFill}
        />
        {items.map(({ section, label }) => {
          const selected = section === activeSection;
          return (
            <Pressable
              key={section}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => onSelect(section)}
              style={({ pressed }) => [
                styles.item,
                (selected || pressed) && {
                  backgroundColor: palette.selected,
                  borderColor: selected ? palette.highlight : palette.frame,
                },
                pressed && brassStyles.pressed,
              ]}
            >
              <NavigationIcon section={section} color={palette.highlight} />
              <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
            </Pressable>
          );
        })}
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
    padding: 3,
    gap: 4,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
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
