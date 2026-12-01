import { useEffect, useState } from 'react';
import { CommonActions, useNavigation } from 'expo-router/react-navigation';
import { ActivityIndicator, Text, View } from 'react-native';
import { commonStyles, libraryColors, libraryStyles } from '../../config/theme';
import type { LocalProgress } from '../../models/progress';
import type { ProfileResponse } from '../../services/api/client';
import { loadAccountProgress, loadLocalProgress, signOut } from '../accountService';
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
  const [progress, setProgress] = useState<LocalProgress>({ completedBoards: [], pointsEntries: [] });
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const identity = captureSessionState();
    let active = true;
    const current = () => active && isCurrentSessionState(identity);
    setProfile(null);
    setProgress({ completedBoards: [], pointsEntries: [] });
    setErrorMessage('');
    setIsLoading(true);
    setIsSigningOut(false);
    void (async () => {
      try {
        const account = await loadAccountProgress();
        if (!current()) return;
        setProfile(account.profile);
        setProgress(account.progress);
      } catch (error: unknown) {
        if (!current()) return;
        console.error('Unable to load progress.', error);
        setErrorMessage(error instanceof Error ? error.message : 'Nie udało się pobrać progresu.');
        try {
          const local = await loadLocalProgress();
          if (current()) setProgress(local);
        } catch {
          if (current()) setProgress({ completedBoards: [], pointsEntries: [] });
        }
      } finally {
        if (current()) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session]);

  const totalPoints = progress.pointsEntries.reduce((sum, entry) => sum + entry.points, 0);

  function returnToWelcome() {
    // Reset usuwa formularz z historii również po wejściu jako gość z logowania lub rejestracji.
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'index' }] }));
    leaveGuest();
  }

  return (
    <View style={commonStyles.screenContent}>
      <Text style={[commonStyles.title, libraryStyles.text]}>Profil gracza</Text>
      <Text style={[commonStyles.subtitle, libraryStyles.muted]}>
        {session ? 'Progres jest połączony z Twoim kontem.' : 'Tryb gościa zapisuje progres lokalnie na tym urządzeniu.'}
      </Text>
      {isLoading && <ActivityIndicator color={libraryColors.action} />}
      {errorMessage ? <Text style={{ color: libraryColors.error, marginBottom: 12 }}>{errorMessage}</Text> : null}
      <View style={[commonStyles.card, libraryStyles.cardFill, libraryStyles.cardFrame]}>
        <Text style={[libraryStyles.text, { fontSize: 19, fontWeight: '800' }]}>{profile?.display_name ?? (session ? 'Konto' : 'Gość')}</Text>
        {profile?.email ? <Text style={[libraryStyles.muted, { marginTop: 4 }]}>{profile.email}</Text> : null}
        <Text style={[libraryStyles.muted, { marginTop: 8 }]}>Ukończone plansze: {progress.completedBoards.length}</Text>
        <Text style={[libraryStyles.muted, { marginTop: 4 }]}>Punkty: {totalPoints}</Text>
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
    </View>
  );
}
