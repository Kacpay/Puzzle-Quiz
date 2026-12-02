import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { createContext, useState, type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '../account/SessionProvider';
import { contentCatalog } from '../content/catalog';
import { BottomNavigationBar, bottomNavigationBarMinHeight, type BottomNavigationSection } from './BottomNavigationBar';

const paddingTop = 4;
const paddingBottom = 8;
export const BottomNavigationHeightContext = createContext(0);

export function SharedBottomNavigation({ children }: PropsWithChildren) {
  const { access } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { categoryId } = useGlobalSearchParams<{ categoryId?: string | string[] }>();
  const { bottom } = useSafeAreaInsets();
  const [measuredHeight, setMeasuredHeight] = useState<number>();

  const activeSection = pathname === '/profile' ? 'profile' : pathname === '/settings' ? 'settings' : undefined;
  const visible = access.main && (pathname === '/categories' || pathname === '/boards' || activeSection !== undefined);
  const category = pathname === '/boards' && typeof categoryId === 'string'
    ? contentCatalog.getCategoryById(categoryId)
    : undefined;

  function openSection(next: BottomNavigationSection) {
    if (next === activeSection) return;
    // Po otwarciu sekcji z listy plansz Wstecz ma prowadzić bezpośrednio do kategorii.
    if (pathname === '/boards' || activeSection) router.replace(`/${next}`);
    else router.navigate(`/${next}`);
  }

  // Układ scen korzysta z wysokości nakładki, także gdy większy tekst powiększy pasek.
  const reservedHeight = measuredHeight ?? (bottomNavigationBarMinHeight + paddingTop + paddingBottom + bottom);

  return (
    <BottomNavigationHeightContext.Provider value={reservedHeight}>
      {children}
      {visible && (
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          pointerEvents="box-none"
          style={styles.overlay}
          onLayout={(event) => setMeasuredHeight(event.nativeEvent.layout.height)}
        >
          <BottomNavigationBar activeSection={activeSection} categoryId={category?.id} onSelect={openSection} />
        </SafeAreaView>
      )}
    </BottomNavigationHeightContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 1, paddingHorizontal: 28, paddingTop, paddingBottom },
});
