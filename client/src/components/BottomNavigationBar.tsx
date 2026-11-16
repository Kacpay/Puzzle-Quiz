import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../config/theme';

export type BottomNavigationSection = 'profile' | 'settings';

type Props = {
  activeSection?: BottomNavigationSection;
  onSelect: (section: BottomNavigationSection) => void;
};

const items = [
  { section: 'profile', label: 'Profil', icon: '👤' },
  { section: 'settings', label: 'Ustawienia gry', icon: '⚙' },
] as const;

export function BottomNavigationBar({ activeSection, onSelect }: Props) {
  return (
    <View style={styles.bar}>
      {items.map(({ section, label, icon }) => {
        const selected = section === activeSection;
        return (
          <Pressable
            key={section}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onSelect(section)}
            style={({ pressed }) => [styles.item, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text accessible={false} style={[styles.icon, selected && styles.activeText]}>{icon}</Text>
            <Text style={[styles.label, selected && styles.activeText]}>{label}</Text>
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
  selected: { backgroundColor: colors.background },
  pressed: { opacity: 0.7 },
  icon: { color: colors.muted, fontSize: 20 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 2, textAlign: 'center' },
  activeText: { color: colors.primary },
});
