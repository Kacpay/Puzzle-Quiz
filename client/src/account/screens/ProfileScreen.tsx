import { useEffect, useState } from 'react';
import { CommonActions, useNavigation } from 'expo-router/react-navigation';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { commonStyles, libraryColors, libraryStyles } from '../../config/theme';
import type { ProfileResponse } from '../../services/api/client';
import { loadProfile, signOut } from '../accountService';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useSession } from '../SessionProvider';
import { captureSessionState, isCurrentSessionState } from '../session';
export function ProfileScreen() {
  const { session } = useSession();
  return <ProfileView key={session?.userId ?? 'guest'} />;
}

function ProfileView() {
  const { session, isGuest, leaveGuest } = useSession();
  const navigation = useNavigation();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const identity = captureSessionState();
    let active = true;
    const current = () => active && isCurrentSessionState(identity);
    setProfile(null);
    setErrorMessage('');
    setIsLoading(true);
    setIsSigningOut(false);
    void (async () => {
      try {
        const accountProfile = await loadProfile();
        if (!current()) return;
        setProfile(accountProfile);
      } catch (error: unknown) {
        if (!current()) return;
        console.error('Unable to load profile.', error);
        setErrorMessage('Nie udało się pobrać danych profilu.');
      } finally {
        if (current()) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session]);

  function returnToWelcome() {
    // Reset usuwa formularz z historii również po wejściu jako gość z logowania lub rejestracji.
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'index' }] }));
    leaveGuest();
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
      <Text style={[commonStyles.title, libraryStyles.text]}>Profil gracza</Text>
      <Text style={[commonStyles.subtitle, libraryStyles.muted]}>
        {session ? 'Postęp jest połączony z Twoim kontem.' : 'Tryb gościa zapisuje postęp lokalnie na tym urządzeniu.'}
      </Text>
      {isLoading && <ActivityIndicator color={libraryColors.action} />}
      {errorMessage ? <Text style={{ color: libraryColors.error, marginBottom: 12 }}>{errorMessage}</Text> : null}
      <View style={[commonStyles.card, libraryStyles.cardFill, libraryStyles.cardFrame]}>
        <Text style={[libraryStyles.text, { fontSize: 19, fontWeight: '800' }]}>{profile?.display_name ?? (session ? 'Konto' : 'Gość')}</Text>
        {profile?.email ? <Text style={[libraryStyles.muted, { marginTop: 4 }]}>{profile.email}</Text> : null}
      </View>
      <Text style={[libraryStyles.text, { fontSize: 20, fontWeight: '800', marginBottom: 10 }]}>Ustawienia gry</Text>
      <View style={[commonStyles.card, libraryStyles.cardFill, libraryStyles.cardFrame]}>
        <Text style={[libraryStyles.muted, { fontSize: 16, lineHeight: 24 }]}>
          Opcje ustawień gry będą dostępne w kolejnych wersjach aplikacji.
        </Text>
      </View>
      {session && (
        <PrimaryButton
          label="Wyloguj"
          variant="secondary"
          onPress={() => {
            if (isSigningOut) return;
            setIsSigningOut(true);
            void signOut().catch((error: unknown) => {
              setErrorMessage(error instanceof Error ? error.message : 'Nie udało się wylogować.');
              setIsSigningOut(false);
            });
          }}
        />
      )}
      {isGuest && (
        <PrimaryButton label="Zakończ tryb gościa" variant="secondary" onPress={returnToWelcome} />
      )}
    </ScrollView>
  );
}
