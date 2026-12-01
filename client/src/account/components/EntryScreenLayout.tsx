import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import puzzleQuizLogo from '../../../assets/puzzlequiz-logo.png';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ScreenBackground } from '../../components/ScreenBackground';
import { libraryBackground } from '../../config/screenBackgrounds';
import { getBrassPalette, libraryColors } from '../../config/theme';

const brassPalette = getBrassPalette();
const dividerGradient = [brassPalette.highlight, brassPalette.frame] as const;

export function EntryWallpaper() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ScreenBackground background={libraryBackground} />
      <LinearGradient
        colors={libraryColors.headingGradient}
        locations={libraryColors.headingGradientLocations}
        style={styles.logoBackdrop}
      />
    </View>
  );
}

export function EntryScreenLayout({
  children, bottomSpacing = 60, heading,
}: PropsWithChildren<{ bottomSpacing?: number; heading?: ReactNode }>) {
  const insets = useSafeAreaInsets();
  const horizontalPadding = { paddingLeft: 28 + insets.left, paddingRight: 28 + insets.right };
  const hasHeading = heading != null;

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
          <LinearGradient pointerEvents="none" colors={dividerGradient} style={styles.panelDivider} />
          {hasHeading && (
            <View>
              <LinearGradient
                pointerEvents="none"
                colors={libraryColors.headingGradient}
                locations={libraryColors.headingGradientLocations}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.panelContent, styles.panelTopSpacing, horizontalPadding]}>{heading}</View>
            </View>
          )}
          <View style={[
            styles.panelContent,
            !hasHeading && styles.panelTopSpacing,
            horizontalPadding,
            { paddingBottom: Math.max(bottomSpacing, insets.bottom + 16) },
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
  if (outlined) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.button, styles.outlinedButton, (pressed || disabled) && styles.dimmedButton]}
      >
        <Text style={styles.outlinedLabel}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <PrimaryButton
      label={label}
      disabled={disabled}
      onPress={onPress}
      style={styles.button}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'space-between' },
  logoBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 180,
  },
  logo: { width: 267, maxWidth: '78%', height: 89, marginBottom: 16 },
  panel: {
    backgroundColor: libraryColors.entryPanel,
  },
  panelDivider: { height: 2 },
  panelContent: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  panelTopSpacing: { paddingTop: 22 },
  button: {
    minHeight: 56, marginTop: 0, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16,
  },
  outlinedButton: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent', borderWidth: 1, borderColor: libraryColors.outline,
  },
  outlinedLabel: { color: libraryColors.text, fontSize: 16, fontWeight: '500', textAlign: 'center' },
  dimmedButton: { opacity: 0.85 },
});
