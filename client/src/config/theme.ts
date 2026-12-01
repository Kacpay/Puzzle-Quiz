import { StyleSheet } from 'react-native';

export const colors = {
  background: '#101827',
  surface: '#1B2940',
  primary: '#55D6BE',
  secondary: '#FFCC66',
  text: '#F5F7FA',
  muted: '#AAB7C8',
  danger: '#FF7676',
  border: '#30415D',
};

const screenContent = { flex: 1, padding: 24 };

export const commonStyles = StyleSheet.create({
  screenContent,
  screen: {
    ...screenContent,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    padding: 18,
  },
});
