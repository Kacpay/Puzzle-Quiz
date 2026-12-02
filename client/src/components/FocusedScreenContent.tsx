import { useIsFocused } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

export function FocusedScreenContent({ children }: PropsWithChildren) {
  const isFocused = useIsFocused();

  // Ukrycie treści ustępującej sceny zapobiega prześwitywaniu bez utraty stanu listy lub formularza.
  return (
    <View
      aria-hidden={!isFocused}
      pointerEvents={isFocused ? 'auto' : 'none'}
      style={[styles.content, !isFocused && styles.hidden]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  hidden: { opacity: 0 },
});
