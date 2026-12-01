import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../config/theme';

export type BottomNavigationSection = 'profile' | 'settings';
export type BottomNavigationAppearance = 'default' | 'library';

type Props = {
  activeSection?: BottomNavigationSection;
  onSelect: (section: BottomNavigationSection) => void;
  appearance?: BottomNavigationAppearance;
};

const items = [
  { section: 'profile', label: 'Profil', icon: '👤' },
  { section: 'settings', label: 'Ustawienia gry', icon: '⚙' },
] as const;

export function BottomNavigationBar({ activeSection, onSelect, appearance = 'default' }: Props) {
  const isLibrary = appearance === 'library';

  return (
    <View style={[styles.bar, isLibrary && styles.libraryBar]}>
      {items.map(({ section, label, icon }) => {
        const selected = section === activeSection;
        return (
          <Pressable
            key={section}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onSelect(section)}
            style={({ pressed }) => [styles.item, isLibrary && styles.libraryItem, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text accessible={false} style={[styles.icon, isLibrary && styles.libraryIcon, selected && styles.activeText]}>{icon}</Text>
            <Text style={[styles.label, isLibrary && styles.libraryLabel, selected && styles.activeText]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 8,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, minHeight: 48 },
  libraryBar: {
    alignSelf: 'center', width: '100%', maxWidth: 328, borderRadius: 14,
    borderTopWidth: 0, backgroundColor: 'rgba(60, 58, 42, 0.94)', paddingHorizontal: 4, paddingVertical: 2, gap: 4,
  },
  libraryItem: { flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
  libraryIcon: { color: '#FCFAF4', fontSize: 18 },
  libraryLabel: { color: '#FCFAF4', marginTop: 0, textAlign: 'center' },
  selected: { backgroundColor: colors.background },
  pressed: { opacity: 0.7 },
  icon: { color: colors.muted, fontSize: 20 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 2, textAlign: 'center' },
  activeText: { color: colors.primary },
});
