import { useEffect } from 'react';
import { startProgressSync } from '../progress/autoSync';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '../config/theme';
import { SessionProvider, useSession } from '../account/SessionProvider';

export default function RootLayout() {
  return <SessionProvider><SessionStack /></SessionProvider>;
}

function SessionStack() {
  const { access } = useSession();
  useEffect(() => startProgressSync(), []);
  return (
    <>
      <StatusBar style="light" />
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
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ title: 'Twoje konto' }} />
        </Stack.Protected>
        <Stack.Protected guard={access.main}>
          <Stack.Screen name="categories" options={{ title: 'Kategorie' }} />
          <Stack.Screen name="boards" options={{ title: 'Plansze' }} />
          <Stack.Screen name="game/[boardId]" options={{ title: 'Rozgrywka' }} />
          <Stack.Screen name="result" options={{ title: 'Wynik', headerBackVisible: false }} />
          <Stack.Screen name="profile" options={{ title: 'Profil' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
