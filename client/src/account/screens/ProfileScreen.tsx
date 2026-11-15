import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { colors, commonStyles } from '../../config/theme';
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
  const { session } = useSession();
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

  return (
    <View style={commonStyles.screen}>
      <Text style={commonStyles.title}>Profil gracza</Text>
      <Text style={commonStyles.subtitle}>
        {session ? 'Progres jest połączony z Twoim kontem.' : 'Tryb gościa zapisuje progres lokalnie na tym urządzeniu.'}
      </Text>
      {isLoading && <ActivityIndicator color={colors.primary} />}
      {errorMessage ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{errorMessage}</Text> : null}
      <View style={commonStyles.card}>
        <Text style={{ color: colors.text, fontSize: 19, fontWeight: '800' }}>{profile?.display_name ?? (session ? 'Konto' : 'Gość')}</Text>
        {profile?.email ? <Text style={{ color: colors.muted, marginTop: 4 }}>{profile.email}</Text> : null}
        <Text style={{ color: colors.muted, marginTop: 8 }}>Ukończone plansze: {progress.completedBoards.length}</Text>
        <Text style={{ color: colors.muted, marginTop: 4 }}>Punkty: {totalPoints}</Text>
      </View>
      <PrimaryButton label="Ustawienia rozgrywki" variant="ghost" onPress={() => undefined} />
      {session && (
        <PrimaryButton
          label="Wyloguj"
          variant="ghost"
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
    </View>
  );
}
