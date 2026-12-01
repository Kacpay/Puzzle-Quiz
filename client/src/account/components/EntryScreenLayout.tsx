import type { PropsWithChildren } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import puzzleQuizLogo from '../../../assets/puzzlequiz-logo.png';
import { ScreenBackground } from '../../components/ScreenBackground';
import { libraryBackground } from '../../config/screenBackgrounds';

export const entryColors = {
  text: '#FCFAF4',
  muted: '#E5D9C8',
  ink: '#27251D',
  action: '#B9C2AC',
  field: '#302B24',
  fieldBorder: '#AEA18E',
  error: '#FFCDC1',
};

export function EntryWallpaper() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ScreenBackground background={libraryBackground} />
      <View style={styles.logoBackdrop} />
    </View>
  );
}

export function EntryScreenLayout({ children, bottomSpacing = 60 }: PropsWithChildren<{ bottomSpacing?: number }>) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={puzzleQuizLogo}
          resizeMode="contain"
          accessibilityLabel="PuzzleQuiz"
          accessible
          style={[styles.logo, { marginTop: Math.max(29, insets.top + 5), marginLeft: 14 + insets.left }]}
        />
        <View style={styles.panel}>
          <View style={[
            styles.panelContent,
            {
              paddingBottom: Math.max(bottomSpacing, insets.bottom + 16),
              paddingLeft: 28 + insets.left,
              paddingRight: 28 + insets.right,
            },
          ]}>
            {children}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type EntryButtonProps = {
  label: string;
  onPress: () => void;
  outlined?: boolean;
  disabled?: boolean;
};

export function EntryButton({ label, onPress, outlined = false, disabled = false }: EntryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outlined && styles.outlinedButton,
        (pressed || disabled) && styles.dimmedButton,
      ]}
    >
      <Text style={[styles.buttonLabel, outlined && styles.outlinedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'space-between' },
  logoBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 180,
    backgroundColor: 'rgba(38, 23, 16, 0.18)',
  },
  logo: { width: 267, maxWidth: '78%', height: 89, marginBottom: 16 },
  panel: {
    backgroundColor: 'rgba(43, 28, 20, 0.52)',
    borderTopColor: 'rgba(188, 151, 96, 0.58)',
    borderTopWidth: 2,
  },
  panelContent: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingTop: 22 },
  button: {
    minHeight: 56, justifyContent: 'center', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: entryColors.action,
  },
  outlinedButton: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#D7C7B4' },
  dimmedButton: { opacity: 0.85 },
  buttonLabel: { color: entryColors.ink, fontSize: 16, fontWeight: '500', textAlign: 'center' },
  outlinedLabel: { color: entryColors.text },
});
