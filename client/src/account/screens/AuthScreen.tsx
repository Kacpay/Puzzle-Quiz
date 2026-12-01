import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { brassStyles, getBrassPalette, libraryColors } from '../../config/theme';
import { authenticate } from '../accountService';
import { EntryButton, EntryScreenLayout } from '../components/EntryScreenLayout';
import { useEnterGuest } from '../useEnterGuest';

const brassPalette = getBrassPalette();

export function AuthScreen() {
  const openCategoriesAsGuest = useEnterGuest();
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

  // EntryScreenLayout.tsx ustawia logo i panel formularza oraz umożliwia przewijanie przy klawiaturze.
  return (
    <EntryScreenLayout
      bottomSpacing={isRegistering ? 48 : 60}
      heading={
        <Text accessibilityRole="header" style={styles.title}>
          {isRegistering ? 'Utwórz konto' : 'Witaj ponownie'}
        </Text>
      }
    >
      <View style={isRegistering && styles.registrationFields}>
        {isRegistering && (
          <AuthField
            label="Nazwa użytkownika"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
          />
        )}
        <AuthField
          label="Adres e-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <AuthField label="Hasło" value={password} onChangeText={setPassword} secureTextEntry />
      </View>
      <View style={styles.submit}>
        {errorMessage ? <Text accessibilityLiveRegion="polite" style={styles.error}>{errorMessage}</Text> : null}
        <EntryButton
          label={isSubmitting ? 'Łączenie...' : isRegistering ? 'Utwórz konto' : 'Zaloguj się'}
          disabled={isSubmitting}
          onPress={() => void submit()}
        />
        {isSubmitting && <ActivityIndicator color={libraryColors.action} style={styles.loader} />}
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
          accessibilityRole="button"
          disabled={isSubmitting}
          style={styles.link}
          onPress={openCategoriesAsGuest}
        >
          <Text style={styles.linkLabel}>Kontynuuj jako gość</Text>
        </Pressable>
      </View>
    </EntryScreenLayout>
  );
}

function AuthField({ label, ...inputProps }: TextInputProps & { label: string }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={[brassStyles.frame, styles.fieldFrame]}>
        <TextInput {...inputProps} accessibilityLabel={label} underlineColorAndroid="transparent" style={styles.input} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: libraryColors.text,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 26,
  },
  registrationFields: { gap: 12 },
  label: { color: libraryColors.text, fontSize: 14, lineHeight: 21, marginBottom: 3 },
  fieldFrame: {
    borderRadius: 14, backgroundColor: libraryColors.field,
    borderColor: brassPalette.frame, borderTopColor: brassPalette.highlight,
  },
  input: { minHeight: 46, paddingHorizontal: 14, paddingVertical: 10, color: libraryColors.text, fontSize: 14 },
  submit: { marginTop: 40 },
  error: { color: libraryColors.error, marginBottom: 8 },
  loader: { marginTop: 8 },
  links: { marginTop: 9 },
  link: { minHeight: 36, justifyContent: 'center' },
  linkLabel: { color: libraryColors.muted, fontSize: 13, lineHeight: 18 },
});
