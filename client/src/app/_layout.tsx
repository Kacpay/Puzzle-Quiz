import { useEffect } from 'react';
import { startProgressSync } from '../progress/autoSync';
import { Stack } from 'expo-router';
import { ThemeProvider, useTheme } from 'expo-router/react-navigation';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { colors, libraryColors } from '../config/theme';
import { SessionProvider, useSession } from '../account/SessionProvider';
import { EntryWallpaper } from '../account/components/EntryScreenLayout';

const entryScreenOptions = { headerShown: false, contentStyle: { backgroundColor: 'transparent' } };
const libraryHeaderOptions = {
  headerStyle: { backgroundColor: libraryColors.header },
  headerTintColor: libraryColors.text,
};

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
      {/* Przezroczysty stos odsłania tę samą tapetę podczas przejścia między ekranami wejściowymi. */}
      {access.entry && <EntryWallpaper />}
      <ThemeProvider value={stackTheme}>
        <Stack
          initialRouteName={access.entry ? 'index' : 'categories'}
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={access.entry}>
            <Stack.Screen name="index" options={entryScreenOptions} />
            <Stack.Screen name="auth" options={entryScreenOptions} />
          </Stack.Protected>
          <Stack.Protected guard={access.main}>
            <Stack.Screen name="categories" options={{ title: 'Kategorie', headerShown: false }} />
            <Stack.Screen name="boards" options={{ title: 'Plansze' }} />
            <Stack.Screen name="game/[boardId]" options={{ headerShown: false }} />
            <Stack.Screen name="result" options={{ title: 'Wynik', headerBackVisible: false }} />
            <Stack.Screen name="profile" options={{ title: 'Profil', ...libraryHeaderOptions }} />
            <Stack.Screen name="settings" options={{ title: 'Ustawienia gry', ...libraryHeaderOptions }} />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </View>
  );
}
