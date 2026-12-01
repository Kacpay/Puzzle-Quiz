import type { PropsWithChildren } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNavigationBar, type BottomNavigationSection } from './BottomNavigationBar';

export function BottomNavigationLayout({
  children, activeSection, categoryId,
}: PropsWithChildren<{
  activeSection?: BottomNavigationSection;
  categoryId?: string;
}>) {
  const router = useRouter();

  function openSection(next: BottomNavigationSection) {
    if (next === activeSection) return;
    if (activeSection) router.replace(`/${next}`);
    else router.navigate(`/${next}`);
  }

  // Pasek jest częścią ekranu, więc animacja nawigatora przesuwa oba jednocześnie.
  return (
    <View style={styles.screen}>
      <View style={styles.screen}>{children}</View>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.bar}>
        <BottomNavigationBar activeSection={activeSection} onSelect={openSection} categoryId={categoryId} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { paddingHorizontal: 28, paddingTop: 4, paddingBottom: 8 },
});
