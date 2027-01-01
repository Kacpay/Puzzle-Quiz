import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { commonStyles, libraryColors, libraryStyles } from '../../config/theme';
import { signOut } from '../accountService';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useSession } from '../SessionProvider';

export function ProfileScreen() {
  const { session } = useSession();
  return <ProfileView key={session?.userId ?? 'guest'} />;
}

function ProfileView() {
  const { session, isGuest, leaveGuest } = useSession();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  function returnToWelcome() {
    // Powrót do powitania usuwa także formularz z historii, a zmiana stanu gościa zamyka trasy główne.
    router.dismissTo('/');
    leaveGuest();
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
      <Text style={[commonStyles.title, libraryStyles.text]}>Profil gracza</Text>
      <Text style={[commonStyles.subtitle, libraryStyles.muted]}>
        {session ? 'Postęp jest połączony z Twoim kontem.' : 'Tryb gościa zapisuje postęp lokalnie na tym urządzeniu.'}
      </Text>
      {errorMessage ? <Text style={{ color: libraryColors.error, marginBottom: 12 }}>{errorMessage}</Text> : null}
      <View style={[commonStyles.card, libraryStyles.cardFill, libraryStyles.cardFrame]}>
        <Text style={[libraryStyles.text, { fontSize: 19, fontWeight: '800' }]}>{session?.displayName ?? (session ? 'Konto' : 'Gość')}</Text>
        {session?.email ? <Text style={[libraryStyles.muted, { marginTop: 4 }]}>{session.email}</Text> : null}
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
            setErrorMessage('');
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
