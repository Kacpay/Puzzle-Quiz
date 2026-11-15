import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, commonStyles } from '../../config/theme';
import { authenticate } from '../accountService';
import { PrimaryButton } from '../../components/PrimaryButton';

export function AuthScreen() {
  const [isRegistering, setIsRegistering] = useState(true);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setErrorMessage('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage('Podaj poprawny adres e-mail.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }
    if (isRegistering && displayName.trim().length < 1) {
      setErrorMessage('Podaj nazwę użytkownika.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authenticate(
        isRegistering
          ? { email: normalizedEmail, password, displayName: displayName.trim() }
          : { email: normalizedEmail, password },
        isRegistering,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nie udało się wykonać operacji.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={commonStyles.screen}>
      <Text style={commonStyles.title}>{isRegistering ? 'Utwórz konto' : 'Witaj ponownie'}</Text>
      <Text style={commonStyles.subtitle}>
        {isRegistering ? 'Załóż konto, aby synchronizować ukończone plansze i punkty.' : 'Zaloguj się, aby pobrać swój progres.'}
      </Text>
      {isRegistering && (
        <TextInput
          placeholder="Nazwa użytkownika"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />
      )}
      <TextInput
        placeholder="E-mail"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextInput
        placeholder="Hasło"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      <PrimaryButton
        label={isSubmitting ? 'Łączenie...' : isRegistering ? 'Zarejestruj konto' : 'Zaloguj się'}
        onPress={() => void submit()}
      />
      {isSubmitting && <ActivityIndicator color={colors.primary} style={styles.loader} />}
      <PrimaryButton
        label={isRegistering ? 'Mam już konto — zaloguj się' : 'Nie mam konta — zarejestruj się'}
        variant="ghost"
        onPress={() => {
          setErrorMessage('');
          setIsRegistering((current) => !current);
        }}
      />
      <Text style={styles.note}>Treści gry działają offline. Konto synchronizuje progres z backendem.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { backgroundColor: colors.surface, borderRadius: 12, color: colors.text, marginBottom: 12, padding: 16 },
  error: { color: colors.danger, marginBottom: 4 },
  loader: { marginTop: 12 },
  note: { color: colors.muted, fontSize: 13, marginTop: 18, textAlign: 'center' },
});
