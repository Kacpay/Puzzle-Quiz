import { useContext, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomNavigationHeightContext } from './SharedBottomNavigation';

export function BottomNavigationLayout({ children }: PropsWithChildren) {
  const reservedHeight = useContext(BottomNavigationHeightContext);
  return <View style={[styles.screen, { paddingBottom: reservedHeight }]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
