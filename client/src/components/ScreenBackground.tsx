import { Image, StyleSheet, View } from 'react-native';

import type { ScreenBackgroundConfig } from '../config/screenBackgrounds';

export function ScreenBackground({ background }: { background: ScreenBackgroundConfig }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: background.color }]}>
      {background.image && <Image source={background.image} resizeMode="cover" style={styles.image} />}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
});
