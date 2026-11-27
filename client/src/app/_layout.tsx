import { useEffect } from 'react';
import { startProgressSync } from '../progress/autoSync';
import { Stack, usePathname, useRouter } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { colors } from '../config/theme';
import { SessionProvider, useSession } from '../account/SessionProvider';
import { BottomNavigationBar, type BottomNavigationSection } from '../components/BottomNavigationBar';

export default function RootLayout() {
  return <SessionProvider><SessionStack /></SessionProvider>;
}

function SessionStack() {
  // Uprawnienia z SessionProvider sterują dostępem do stosu wejściowego i głównego.
  const { access } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const section = pathname === '/profile' ? 'profile' : pathname === '/settings' ? 'settings' : undefined;
  const showBar = access.main && ['/categories', '/boards', '/profile', '/settings'].includes(pathname);

  function openSection(next: BottomNavigationSection) {
    if (next === section) return;
    if (section) router.replace(`/${next}`);
    else router.navigate(`/${next}`);
  }

  useEffect(() => startProgressSync(), []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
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
          <Stack.Screen name="game/[boardId]" options={{ headerShown: false }} />
          <Stack.Screen name="result" options={{ title: 'Wynik', headerBackVisible: false }} />
          <Stack.Screen name="profile" options={{ title: 'Profil' }} />
          <Stack.Screen name="settings" options={{ title: 'Ustawienia gry' }} />
        </Stack.Protected>
      </Stack>
      {showBar && (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ backgroundColor: colors.surface }}>
          <BottomNavigationBar activeSection={section} onSelect={openSection} />
        </SafeAreaView>
      )}
    </View>
  );
}
