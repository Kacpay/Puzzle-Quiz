import type { PropsWithChildren } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../config/theme';
import type { ScreenBackgroundConfig } from '../config/screenBackgrounds';
import { BottomNavigationBar, type BottomNavigationAppearance, type BottomNavigationSection } from './BottomNavigationBar';
import { ScreenBackground } from './ScreenBackground';

export function BottomNavigationLayout({
  children, activeSection, background, barAppearance,
}: PropsWithChildren<{
  activeSection?: BottomNavigationSection;
  background: ScreenBackgroundConfig;
  barAppearance?: BottomNavigationAppearance;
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
      <ScreenBackground background={background} />
      <View style={styles.screen}>{children}</View>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={barAppearance === 'library' ? styles.libraryBar : styles.bar}>
        <BottomNavigationBar activeSection={activeSection} onSelect={openSection} appearance={barAppearance} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { backgroundColor: colors.surface },
  libraryBar: { paddingHorizontal: 28, paddingTop: 4, paddingBottom: 8 },
});
