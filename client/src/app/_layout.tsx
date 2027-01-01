import { useEffect } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { startProgressSync } from '../progress/autoSync';
import { Stack, ThemeProvider, useTheme } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { brassColors, colors, getBrassPalette, libraryColors } from '../config/theme';
import { SessionProvider, useSession } from '../account/SessionProvider';
import { NavigationBackground } from '../components/NavigationBackground';
import { SharedBottomNavigation } from '../components/SharedBottomNavigation';
import { contentCatalog } from '../content/catalog';

const entryScreenOptions = { headerShown: false };
const libraryHeaderOptions = translucentHeaderOptions(libraryColors.header, libraryColors.text);

/** Przyjmuje kolor tła w formacie #RRGGBB i dodaje wspólny kanał alfa nagłówka. */
function translucentHeaderOptions(baseColor: string, tintColor = brassColors.highlightedText) {
  const backgroundColor = `${baseColor}B8`;
  return {
    headerStyle: { backgroundColor: 'transparent' },
    headerTintColor: tintColor,
    headerTitleStyle: { color: tintColor, fontWeight: '700' as const },
    headerShadowVisible: false,
    headerBackground: () => (
      <View pointerEvents="none" style={[styles.headerBackground, { backgroundColor }]}>
        <LinearGradient colors={brassColors.dividerGradient} style={styles.headerDivider} />
      </View>
    ),
  };
}

export default function RootLayout() {
  return <SessionProvider><SessionStack /></SessionProvider>;
}

function SessionStack() {
  // Uprawnienia z SessionProvider sterują dostępem do stosu wejściowego i głównego.
  const { access } = useSession();
  const theme = useTheme();
  const stackTheme = { ...theme, colors: { ...theme.colors, background: 'transparent' } };

  useEffect(() => startProgressSync(), []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      {/* Tapeta pozostaje pod stosem podczas animacji i wymiany ekranów. */}
      <NavigationBackground />
      <ThemeProvider value={stackTheme}>
        <SharedBottomNavigation>
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: 'transparent' },
            }}
          >
            {/* SDK 58 nie gwarantuje wyboru pierwszego zadeklarowanego ekranu po zmianie ochrony. */}
            <Stack.Protected guard={access.entry} redirectTo="categories">
              <Stack.Screen name="index" options={entryScreenOptions} />
              <Stack.Screen name="auth" options={entryScreenOptions} />
            </Stack.Protected>
            <Stack.Protected guard={access.main} redirectTo="index">
              <Stack.Screen name="categories" options={{ title: 'Kategorie', headerShown: false }} />
              <Stack.Screen name="boards" options={({ route }) => {
                const categoryId = route.params && 'categoryId' in route.params ? route.params.categoryId : undefined;
                const palette = getBrassPalette(typeof categoryId === 'string' ? categoryId : undefined);
                return { title: 'Plansze', ...translucentHeaderOptions(palette.surface[2]) };
              }} />
              <Stack.Screen name="game/[boardId]" options={{ headerShown: false, gestureEnabled: false }} />
              <Stack.Screen name="result" options={({ route }) => {
                const boardId = route.params && 'boardId' in route.params ? route.params.boardId : undefined;
                const board = typeof boardId === 'string' ? contentCatalog.getBoardById(boardId) : undefined;
                const palette = getBrassPalette(board?.categoryId);
                return { title: 'Wynik', headerBackVisible: false, ...translucentHeaderOptions(palette.surface[2]) };
              }} />
              <Stack.Screen name="profile" options={{ title: 'Profil', ...libraryHeaderOptions }} />
              <Stack.Screen name="progress" options={{ title: 'Postęp gracza', ...libraryHeaderOptions }} />
            </Stack.Protected>
          </Stack>
        </SharedBottomNavigation>
      </ThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBackground: { flex: 1, justifyContent: 'flex-end' },
  headerDivider: { height: 2 },
});
