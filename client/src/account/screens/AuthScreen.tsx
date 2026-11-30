import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { authenticate } from '../accountService';
import { EntryButton, entryColors, EntryScreenLayout } from '../components/EntryScreenLayout';

export function AuthScreen() {
  const router = useRouter();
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

  // EntryScreenLayout.tsx ustawia tapetę, logo i panel formularza oraz umożliwia przewijanie przy klawiaturze.
  return (
    <EntryScreenLayout bottomSpacing={isRegistering ? 48 : 60}>
      <Text accessibilityRole="header" style={styles.title}>
        {isRegistering ? 'Utwórz konto' : 'Witaj ponownie'}
      </Text>
      <View style={isRegistering && styles.registrationFields}>
        {isRegistering && (
          <View>
            <Text style={styles.label}>Nazwa użytkownika</Text>
            <TextInput
              accessibilityLabel="Nazwa użytkownika"
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
            />
          </View>
        )}
        <View>
          <Text style={styles.label}>Adres e-mail</Text>
          <TextInput
            accessibilityLabel="Adres e-mail"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <View>
          <Text style={styles.label}>Hasło</Text>
          <TextInput
            accessibilityLabel="Hasło"
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>
      </View>
      <View style={styles.submit}>
        {errorMessage ? <Text accessibilityLiveRegion="polite" style={styles.error}>{errorMessage}</Text> : null}
        <EntryButton
          label={isSubmitting ? 'Łączenie...' : isRegistering ? 'Utwórz konto' : 'Zaloguj się'}
          disabled={isSubmitting}
          onPress={() => void submit()}
        />
        {isSubmitting && <ActivityIndicator color={entryColors.action} style={styles.loader} />}
      </View>
      <View style={styles.links}>
        <Pressable
          accessibilityRole="button"
          style={styles.link}
          onPress={() => {
            setErrorMessage('');
            setIsRegistering((current) => !current);
          }}
        >
          <Text style={styles.linkLabel}>
            {isRegistering ? 'Masz już konto? Zaloguj się' : 'Nie masz konta? Zarejestruj się'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Powrót do powitania"
          style={styles.link}
          onPress={() => router.dismissTo('/')}
        >
          <Text style={styles.linkLabel}>‹  Powrót do powitania</Text>
        </Pressable>
      </View>
    </EntryScreenLayout>
  );
}

const styles = StyleSheet.create({
  title: {
    color: entryColors.text,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 26,
  },
  registrationFields: { gap: 12 },
  label: { color: entryColors.text, fontSize: 14, lineHeight: 21, marginBottom: 3 },
  input: {
    minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14,
    backgroundColor: entryColors.field, borderColor: entryColors.fieldBorder, borderWidth: 1,
    color: entryColors.text, fontSize: 14,
  },
  submit: { marginTop: 40 },
  error: { color: entryColors.error, marginBottom: 8 },
  loader: { marginTop: 8 },
  links: { marginTop: 9 },
  link: { minHeight: 36, justifyContent: 'center' },
  linkLabel: { color: entryColors.muted, fontSize: 13, lineHeight: 18 },
});
