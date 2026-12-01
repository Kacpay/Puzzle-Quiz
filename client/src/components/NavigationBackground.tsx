import { LinearGradient } from 'expo-linear-gradient';
import { useGlobalSearchParams, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useSession } from '../account/SessionProvider';
import { getCategoryBackground, libraryBackground, sharedBackground } from '../config/screenBackgrounds';
import { libraryColors } from '../config/theme';
import { contentCatalog } from '../content/catalog';
import { ScreenBackground } from './ScreenBackground';

type BackgroundRouteParams = {
  categoryId?: string | string[];
  boardId?: string | string[];
};

function resolveScreenBackground(pathname: string, { categoryId, boardId }: BackgroundRouteParams) {
  if (pathname === '/boards') {
    const category = typeof categoryId === 'string' ? contentCatalog.getCategoryById(categoryId) : undefined;
    return getCategoryBackground(category?.id);
  }

  if (pathname === '/result' || pathname.startsWith('/game/')) {
    const board = typeof boardId === 'string' ? contentCatalog.getBoardById(boardId) : undefined;
    return getCategoryBackground(board?.categoryId);
  }

  return sharedBackground;
}

export function NavigationBackground() {
  const { access } = useSession();
  const pathname = usePathname();
  const params = useGlobalSearchParams<BackgroundRouteParams>();
  // Uprawnienia uwzględniają również chwilę, gdy stos przekierowuje po zmianie sesji.
  const showEntryBackground = access.entry && (!access.main || pathname === '/' || pathname === '/auth');
  const background = showEntryBackground ? libraryBackground : resolveScreenBackground(pathname, params);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ScreenBackground background={background} />
      {showEntryBackground && (
        <LinearGradient
          colors={libraryColors.headingGradient}
          locations={libraryColors.headingGradientLocations}
          style={styles.logoBackdrop}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logoBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: 180 },
});
