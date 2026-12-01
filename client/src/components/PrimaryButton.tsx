import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { brassColors, type BrassPalette } from '../config/theme';
import { BrassButton } from './BrassButton';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  palette?: BrassPalette;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, variant = 'primary', palette, disabled, style }: Props) {
  const emphasized = variant === 'primary';
  return (
    <BrassButton
      onPress={onPress}
      palette={palette}
      emphasized={emphasized}
      disabled={disabled}
      style={[styles.button, style, disabled && styles.disabled]}
    >
      <Text style={[styles.label, emphasized && styles.emphasizedLabel]}>{label}</Text>
    </BrassButton>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    padding: 15,
  },
  disabled: { opacity: 0.85 },
  label: { color: brassColors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  emphasizedLabel: { color: brassColors.highlightedText },
});
